// Hooks for reading/writing guide progress and bound note fields.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { now } from '../data/ids';
import type { ID } from '../data/types';
import { saveBound, type Bind } from './binding';
import { LESSONS, STAGES } from './lessons';
import type { GuideLesson, GuideProgress, NoteKind } from './types';

/** Lessons in display order: by stage, then as written. */
export const ORDERED_LESSONS: GuideLesson[] = STAGES.flatMap((s) => LESSONS.filter((l) => l.stage === s.id));

const rowId = (bookId: ID, lessonId: string) => `${bookId}:${lessonId}`;
const blank = (bookId: ID, lessonId: string): GuideProgress => ({ id: rowId(bookId, lessonId), bookId, lessonId, done: false, answers: {}, bindings: {}, updatedAt: 0 });

// Serialise progress writes per row so answer/binding/done updates never clobber each other.
const queues = new Map<string, Promise<unknown>>();
function mutate(bookId: ID, lessonId: string, fn: (p: GuideProgress) => GuideProgress): Promise<void> {
  const id = rowId(bookId, lessonId);
  const next = (queues.get(id) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const cur = (await db.guide.get(id)) ?? blank(bookId, lessonId);
    await db.guide.put({ ...fn(cur), updatedAt: now() });
  });
  queues.set(id, next);
  return next;
}

/** Every progress row of a book, keyed by lesson id. */
export function useGuideProgress(bookId: ID): { rows: GuideProgress[]; byLesson: Map<string, GuideProgress> } {
  const live = useLiveQuery(() => db.guide.where('bookId').equals(bookId).toArray(), [bookId]);
  const rows = useMemo(() => live ?? [], [live]);
  const byLesson = useMemo(() => new Map(rows.map((r) => [r.lessonId, r])), [rows]);
  return { rows, byLesson };
}

/** Progress for one lesson plus setters. */
export function useLessonProgress(bookId: ID, lessonId: string) {
  const live = useLiveQuery(() => db.guide.get(rowId(bookId, lessonId)), [bookId, lessonId]);
  const progress = useMemo(() => live ?? blank(bookId, lessonId), [live, bookId, lessonId]);
  const setAnswer = useCallback((fieldId: string, text: string) =>
    mutate(bookId, lessonId, (p) => ({ ...p, answers: { ...p.answers, [fieldId]: text } })), [bookId, lessonId]);
  const setBinding = useCallback((kind: NoteKind, noteId: ID | undefined) =>
    mutate(bookId, lessonId, (p) => ({ ...p, bindings: { ...p.bindings, [kind]: noteId } })), [bookId, lessonId]);
  const setDone = useCallback((done: boolean) => mutate(bookId, lessonId, (p) => ({ ...p, done })), [bookId, lessonId]);
  return { progress, setAnswer, setBinding, setDone };
}

/**
 * A text field with local state while typing. `value` is the saved value (live from the db);
 * `save` persists. Saves are debounced, flushed on blur and on unmount, and the live-query echo
 * never overwrites what the user is typing. Returns a "saved" flag that flashes after a save.
 */
export function useSavedField(value: string, save: (text: string) => Promise<void>, ms: number) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(false);
  const focused = useRef(false);
  const dirty = useRef(false);
  const latest = useRef(text);
  const timer = useRef<number | undefined>(undefined);
  const saveRef = useRef(save);
  saveRef.current = save;
  const tick = useRef<number | undefined>(undefined);

  // Adopt outside changes (e.g. note edited elsewhere) only when not typing.
  useEffect(() => {
    if (!focused.current && !dirty.current) { setText(value); latest.current = value; }
  }, [value]);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    await saveRef.current(latest.current);
    setSaved(true);
    window.clearTimeout(tick.current);
    tick.current = window.setTimeout(() => setSaved(false), 1800);
  }, []);

  useEffect(() => () => {
    window.clearTimeout(tick.current);
    if (dirty.current) { window.clearTimeout(timer.current); dirty.current = false; void saveRef.current(latest.current); }
  }, []);

  const onChange = useCallback((v: string) => {
    setText(v); latest.current = v; dirty.current = true; setSaved(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), ms);
  }, [flush, ms]);
  const onFocus = useCallback(() => { focused.current = true; }, []);
  const onBlur = useCallback(() => { focused.current = false; void flush(); }, [flush]);
  return { text, saved, onChange, onFocus, onBlur };
}

/** Bound field: reads from / writes to an attribute of the note with id `noteId` (saves are serialised per note). */
export function useBoundField(noteId: ID, current: string, bind: Bind) {
  const bindRef = useRef(bind);
  bindRef.current = bind;
  const save = useCallback((t: string) => saveBound(noteId, bindRef.current, t), [noteId]);
  return useSavedField(current, save, 500);
}

/** Unbound field: stored in the lesson's answers. */
export function useAnswerField(bookId: ID, lessonId: string, fieldId: string, current: string) {
  const save = useCallback((t: string) => mutate(bookId, lessonId, (p) => ({ ...p, answers: { ...p.answers, [fieldId]: t } })), [bookId, lessonId, fieldId]);
  return useSavedField(current, save, 400);
}
