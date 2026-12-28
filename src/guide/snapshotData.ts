// Assembles "Your story so far" from notes + guide answers. Pure: no React, no database.
import type { NoteRef } from '../visual/useBookNotes';
import type { Note } from '../data/types';
import { candidatesFor, fieldValue, lessonFor, preferredBinding, readBound, resolveNote } from './binding';
import { LESSONS } from './lessons';
import type { GuideProgress, NoteKind } from './types';

export interface SnapItem { label: string; value: string; lessonId?: string }
export interface SnapGroup { key: string; title?: string; image?: string; note?: Note; items: SnapItem[] }
export interface SnapSection { id: string; title: string; groups: SnapGroup[]; emptyHint?: string }
export interface Snapshot { sections: SnapSection[]; decided: number; open: number; gaps: SnapItem[] }

const SPEC: { id: string; title: string; kind: NoteKind; keys: string[]; each?: boolean; emptyHint?: string }[] = [
  { id: 'protagonist', title: 'Protagonist', kind: 'protagonist', keys: ['Want', 'Need', 'Lie believed', 'Ghost / Wound', 'Flaw', 'Fear', 'Strength'] },
  { id: 'antagonist', title: 'Antagonist', kind: 'antagonist', keys: ['Want', 'Methods', 'Weakness'] },
  { id: 'crew', title: 'Crew', kind: 'character', keys: ['Plot job', 'Want', 'Secret'], each: true, emptyHint: 'No crew members yet. Add them as supporting characters in your notes.' },
  { id: 'magic', title: 'Magic', kind: 'magic', keys: ['How it works', 'Cost of magic', 'Hard limit', 'Climax use'] },
  { id: 'plot', title: 'Plot spine', kind: 'plot', keys: ['The prize (X)', 'The mark', 'Deadline / clock', 'The way in', 'The obstacle', 'The way out', 'The twist (who else wants X)', 'How they still win'] },
  { id: 'places', title: 'Places', kind: 'location', keys: ['Mood'], each: true, emptyHint: 'No places yet.' },
];

/** Which sections to point her at first when listing gaps. */
const GAP_PRIORITY = ['premise', 'protagonist', 'plot', 'antagonist', 'magic', 'crew', 'places'];

export function buildSnapshot(notes: NoteRef[], rows: GuideProgress[]): Snapshot {
  const byLesson = new Map(rows.map((r) => [r.lessonId, r]));
  const sections: SnapSection[] = [];

  // Promise & premise: every field of the foundations lessons (bound or not).
  const premiseItems: SnapItem[] = LESSONS.filter((l) => l.stage === 'foundations').flatMap((l) =>
    l.exercises.flatMap((e) => e.fields).map((f) => ({ label: f.label, value: fieldValue(f, byLesson.get(l.id), notes, rows).trim(), lessonId: l.id })));
  if (premiseItems.length) sections.push({ id: 'premise', title: 'Promise & premise', groups: [{ key: 'premise', items: premiseItems }] });

  for (const s of SPEC) {
    const items = (note: Note | undefined): SnapItem[] =>
      s.keys.map((key) => ({ label: key, value: readBound(note, { kind: s.kind, key }).trim(), lessonId: lessonFor(LESSONS, s.kind, key)?.id }));
    let groups: SnapGroup[];
    if (s.each) {
      groups = candidatesFor(s.kind, notes).map((r) => ({ key: r.note.id, title: r.name, image: r.note.imageDataUrl, note: r.note, items: items(r.note) }));
    } else {
      const ref = resolveNote(s.kind, notes, preferredBinding(s.kind, rows));
      groups = [{ key: s.id, title: ref?.name, image: ref?.note.imageDataUrl, note: ref?.note, items: items(ref?.note) }];
    }
    sections.push({ id: s.id, title: s.title, groups, emptyHint: groups.length === 0 ? s.emptyHint : undefined });
  }

  const all = sections.flatMap((s) => s.groups.flatMap((g) => g.items.map((i) => ({ ...i, sec: s.id }))));
  const decided = all.filter((i) => i.value).length;
  const open = all.length - decided;
  const gaps = all
    .filter((i) => !i.value && i.lessonId)
    .sort((a, b) => GAP_PRIORITY.indexOf(a.sec) - GAP_PRIORITY.indexOf(b.sec))
    .slice(0, 3)
    .map(({ label, value, lessonId }) => ({ label, value, lessonId }));
  return { sections, decided, open, gaps };
}
