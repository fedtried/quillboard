// Schema for the guided planning path. Lesson CONTENT lives in lessons.ts; the UI reads only these types.
import type { ID } from '../data/types';

/** Which kind of planning note an exercise field writes into. */
export type NoteKind = 'protagonist' | 'antagonist' | 'character' | 'magic' | 'plot' | 'location';

export interface GuideField {
  id: string; // unique within the lesson
  label: string;
  help?: string; // one short line under the label
  placeholder?: string;
  multiline?: boolean;
  /** If set, the answer is read from and saved to an attribute of a planning note of this kind
   *  (matched by key, case-insensitive, in top-level attributes or any group; created in `group` if missing).
   *  If not set, the answer is stored with the lesson. */
  bind?: { kind: NoteKind; key: string; group?: string };
}

export interface GuideExercise {
  id: string;
  title: string;
  intro?: string;
  fields: GuideField[];
}

export type StageId = 'foundations' | 'character' | 'world' | 'plot' | 'scenes' | 'habits';

export interface GuideStage { id: StageId; title: string; blurb: string }

export interface GuideLesson {
  id: string; // kebab-case, stable
  stage: StageId;
  title: string;
  minutes: number; // honest estimate to read + do the exercise
  summary: string; // one sentence
  idea: string[]; // 2-4 short paragraphs, plain words, written fresh (never copied from a lecture)
  keyPoints: string[]; // 3-5 bullets
  example?: string; // a worked example for a fantasy heist
  pitfalls?: string[]; // 1-3 common mistakes
  sources: { lecture: string; url: string; year?: string }[];
  exercises: GuideExercise[];
  /** Optional pointer to another part of the app that helps with this lesson. */
  appTip?: { label: string; to: 'web' | 'story' | 'maps' | 'moods' | 'planning' };
}

/** Saved progress for one lesson of one book. */
export interface GuideProgress {
  id: string; // `${bookId}:${lessonId}`
  bookId: ID;
  lessonId: string;
  done: boolean;
  answers: Record<string, string>; // fieldId -> text, for unbound fields
  bindings: Partial<Record<NoteKind, ID>>; // which note each kind writes into
  updatedAt: number;
}
