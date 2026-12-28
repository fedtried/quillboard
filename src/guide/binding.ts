// Pure-ish logic that connects guide exercises to the user's real planning notes.
// Nothing here touches React. Only ensureNoteFor / createNoteFor / saveBound talk to the database.
import { db } from '../data/db';
import { newId } from '../data/ids';
import { createBoard, createNote, updateNote } from '../data/repo';
import { templateById } from '../data/templates';
import type { Attribute, Note, ID } from '../data/types';
import { looksLikeCharacter, type NoteRef } from '../visual/useBookNotes';
import type { GuideField, GuideLesson, GuideProgress, NoteKind } from './types';

export type Bind = NonNullable<GuideField['bind']>;

export const KIND_LABEL: Record<NoteKind, string> = {
  protagonist: 'protagonist',
  antagonist: 'antagonist',
  character: 'character',
  magic: 'magic system',
  plot: 'plot outline',
  location: 'location',
};

const norm = (s: string) => s.trim().toLowerCase();
const attrValue = (n: Note, key: string) => n.attributes.find((a) => norm(a.key) === key)?.value ?? '';
const hasGroup = (n: Note, name: string) => n.groups.some((g) => norm(g.name) === name);
/** How much of the note is filled in; used to break ties so the "real" note beats an empty template. */
const filledness = (n: Note) =>
  [...n.attributes, ...n.groups.flatMap((g) => g.attributes)].filter((a) => a.value.trim()).length;

const isProtagonist = (r: NoteRef) => /protagonist|main character|fmc|hero/i.test(r.note.title) || /protagonist|main character|fmc|hero/i.test(attrValue(r.note, 'role'));
const isAntagonist = (r: NoteRef) => /antagonist|villain|client/i.test(r.note.title) || /antagonist|villain|client/i.test(attrValue(r.note, 'role'));

/** Notes that fit a kind, best first. */
export function candidatesFor(kind: NoteKind, notes: NoteRef[]): NoteRef[] {
  const boardName = (r: NoteRef) => r.board?.name ?? '';
  let list: NoteRef[];
  switch (kind) {
    case 'protagonist': list = notes.filter(isProtagonist); break;
    case 'antagonist': list = notes.filter(isAntagonist); break;
    case 'character': list = notes.filter((r) => looksLikeCharacter(r) && !isProtagonist(r) && !isAntagonist(r)); break;
    case 'magic': list = notes.filter((r) => /magic|binding|power/i.test(r.note.title) || /magic|binding|power/i.test(boardName(r))); break;
    case 'plot': list = notes.filter((r) => /heist|plot outline|outline/i.test(r.note.title)); break;
    case 'location': list = notes.filter((r) => /location|place|city|world/i.test(r.note.title) || /location|place|city|world/i.test(boardName(r))); break;
  }
  const score = (r: NoteRef) => (kind === 'location' && hasGroup(r.note, 'sensory') ? 1000 : 0) + filledness(r.note);
  return [...list].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

/** Read the value of a bound attribute (top-level first, then any group). '' if absent. */
export function readBound(note: Note | undefined, bind: Bind): string {
  if (!note) return '';
  const key = norm(bind.key);
  const top = note.attributes.find((a) => norm(a.key) === key);
  if (top) return top.value;
  for (const g of note.groups) {
    const hit = g.attributes.find((a) => norm(a.key) === key);
    if (hit) return hit.value;
  }
  return '';
}

/** Build the patch that writes `value` into the bound attribute. Never drops other attributes. */
export function writeBound(note: Note, bind: Bind, value: string): Partial<Note> {
  const key = norm(bind.key);
  if (note.attributes.some((a) => norm(a.key) === key)) {
    return { attributes: note.attributes.map((a) => (norm(a.key) === key ? { ...a, value } : a)) };
  }
  if (note.groups.some((g) => g.attributes.some((a) => norm(a.key) === key))) {
    return {
      groups: note.groups.map((g) => ({
        ...g,
        attributes: g.attributes.map((a) => (norm(a.key) === key ? { ...a, value } : a)),
      })),
    };
  }
  const fresh: Attribute = { id: newId(), key: bind.key, value };
  if (!bind.group) return { attributes: [...note.attributes, fresh] };
  const gname = norm(bind.group);
  if (note.groups.some((g) => norm(g.name) === gname)) {
    return { groups: note.groups.map((g) => (norm(g.name) === gname ? { ...g, attributes: [...g.attributes, fresh] } : g)) };
  }
  return { groups: [...note.groups, { id: newId(), name: bind.group, attributes: [fresh] }] };
}

// ---- Saving, serialised per note so quick successive field saves never overwrite each other ----
const queues = new Map<ID, Promise<unknown>>();
export function saveBound(noteId: ID, bind: Bind, value: string): Promise<void> {
  const prev = queues.get(noteId) ?? Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(async () => {
      const latest = await db.notes.get(noteId); // always the freshest copy
      if (!latest) return;
      const exists = hasKey(latest, bind);
      if (exists ? readBound(latest, bind) === value : value === '') return; // nothing to change
      await updateNote(noteId, writeBound(latest, bind, value));
    });
  queues.set(noteId, next);
  return next.then(() => undefined);
}
function hasKey(note: Note, bind: Bind): boolean {
  const key = norm(bind.key);
  return note.attributes.some((a) => norm(a.key) === key) || note.groups.some((g) => g.attributes.some((a) => norm(a.key) === key));
}

// ---- Creating notes ----
const TEMPLATE_FOR: Record<NoteKind, string> = {
  protagonist: 'protagonist', antagonist: 'antagonist', character: 'supporting', magic: 'magic', plot: 'heist', location: 'location',
};
const BOARD_FOR: Record<NoteKind, RegExp> = {
  protagonist: /character|cast|people/i, antagonist: /character|cast|people/i, character: /character|cast|people/i,
  magic: /magic/i, plot: /plot|story/i, location: /world|place|location/i,
};

/** Always create a fresh note of this kind from its template, in a sensible board. */
export async function createNoteFor(bookId: ID, kind: NoteKind): Promise<Note> {
  const boards = (await db.boards.where('bookId').equals(bookId).toArray()).filter((b) => !b.trashedAt).sort((a, b) => a.order - b.order);
  const board = boards.find((b) => BOARD_FOR[kind].test(b.name)) ?? boards[0] ?? (await createBoard(bookId, 'Planning'));
  return createNote(board.id, null, templateById(TEMPLATE_FOR[kind]), KIND_LABEL[kind]);
}

/** Return the best existing note for the kind, or create one if there is none. */
export async function ensureNoteFor(bookId: ID, kind: NoteKind): Promise<Note> {
  const boards = (await db.boards.where('bookId').equals(bookId).toArray()).filter((b) => !b.trashedAt);
  const byId = new Map(boards.map((b) => [b.id, b]));
  const notes = boards.length ? await db.notes.where('boardId').anyOf(boards.map((b) => b.id)).filter((n) => !n.trashedAt).toArray() : [];
  const refs: NoteRef[] = notes.map((note) => ({ note, board: byId.get(note.boardId), name: note.title }));
  return candidatesFor(kind, refs)[0]?.note ?? createNoteFor(bookId, kind);
}

// ---- Resolving which note a kind points at ----
/** Saved choice from the most recently touched lesson, so every lesson and the snapshot agree. */
export function preferredBinding(kind: NoteKind, progress: GuideProgress[]): ID | undefined {
  return [...progress].filter((p) => p.bindings[kind]).sort((a, b) => b.updatedAt - a.updatedAt)[0]?.bindings[kind];
}

/** First of `savedIds` that still exists, else the best candidate, else undefined. */
export function resolveNote(kind: NoteKind, notes: NoteRef[], ...savedIds: (ID | undefined)[]): NoteRef | undefined {
  for (const id of savedIds) {
    const hit = id ? notes.find((r) => r.note.id === id) : undefined;
    if (hit) return hit;
  }
  return candidatesFor(kind, notes)[0];
}

/** All bound fields of a lesson. */
export const boundFields = (l: GuideLesson) => l.exercises.flatMap((e) => e.fields).filter((f) => f.bind);

/** Find the lesson whose exercise writes this kind+key (for "Not decided yet" links). */
export function lessonFor(lessons: GuideLesson[], kind: NoteKind, key: string): GuideLesson | undefined {
  return lessons.find((l) => l.exercises.some((e) => e.fields.some((f) => f.bind?.kind === kind && norm(f.bind.key) === norm(key))));
}

/** Current value of any exercise field: from its bound note, or from the lesson's saved answers. */
export function fieldValue(field: GuideField, progress: GuideProgress | undefined, notes: NoteRef[], allProgress: GuideProgress[]): string {
  if (!field.bind) return progress?.answers[field.id] ?? '';
  const ref = resolveNote(field.bind.kind, notes, progress?.bindings[field.bind.kind], preferredBinding(field.bind.kind, allProgress));
  return readBound(ref?.note, field.bind);
}

/** How many of a lesson's fields have an answer, and how many there are. */
export function answerCounts(lesson: GuideLesson, progress: GuideProgress | undefined, notes: NoteRef[], allProgress: GuideProgress[]) {
  const fields = lesson.exercises.flatMap((e) => e.fields);
  return { filled: fields.filter((f) => fieldValue(f, progress, notes, allProgress).trim()).length, total: fields.length };
}
