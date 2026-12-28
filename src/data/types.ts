// Core data model. Everything is stored locally in IndexedDB (see db.ts).

export type ID = string;

export interface Book {
  id: ID;
  title: string;
  subtitle?: string;
  author: string;
  language: string; // BCP-47, e.g. "en"
  coverDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  /** Daily writing goal in words; 0 = none. */
  dailyGoal: number;
  /** Total project goal in words; 0 = none. */
  projectGoal: number;
  trashedAt?: number;
}

export type Matter = 'front' | 'back' | 'body';

/** Chapter kinds, mirroring standard book anatomy. */
export type ChapterKind =
  | 'chapter'
  | 'part'
  | 'copyright'
  | 'dedication'
  | 'epigraph'
  | 'toc'
  | 'foreword'
  | 'preface'
  | 'acknowledgments'
  | 'prologue'
  | 'introduction'
  | 'conclusion'
  | 'epilogue'
  | 'afterword'
  | 'notes'
  | 'about-the-author'
  | 'also-by'
  | 'custom';

export interface Chapter {
  id: ID;
  bookId: ID;
  kind: ChapterKind;
  matter: Matter;
  title: string;
  subtitle?: string;
  /** TipTap/ProseMirror JSON document. */
  content: unknown;
  /** Cached plain-text word count. */
  wordCount: number;
  /** Order within its matter section. */
  order: number;
  createdAt: number;
  updatedAt: number;
  trashedAt?: number;
}

/** One row of the daily writing timeline. */
export interface WritingDay {
  id: string; // `${bookId}:${YYYY-MM-DD}`
  bookId: ID;
  date: string; // YYYY-MM-DD
  /** Net words written that day (end-of-day total minus start-of-day total). */
  words: number;
  /** Total manuscript word count at end of day. */
  total: number;
}

// ---------- Planning boards ----------

/** A board is a top-level planning space (e.g. "Characters", "Worldbuilding"). */
export interface Board {
  id: ID;
  bookId: ID;
  name: string;
  icon?: string; // lucide icon name
  order: number;
  createdAt: number;
  updatedAt: number;
  trashedAt?: number;
}

/** Folders nest inside a board (or inside another folder). */
export interface Folder {
  id: ID;
  boardId: ID;
  parentId: ID | null; // null = board root
  name: string;
  order: number;
  displayMode: 'grid' | 'list';
  createdAt: number;
  updatedAt: number;
  trashedAt?: number;
}

export interface Attribute {
  id: ID;
  key: string;
  value: string;
}

export interface AttributeGroup {
  id: ID;
  name: string;
  attributes: Attribute[];
}

export interface QA {
  id: ID;
  question: string;
  answer: string;
}

export interface Note {
  id: ID;
  boardId: ID;
  folderId: ID | null; // null = board root
  title: string;
  description: string;
  imageDataUrl?: string;
  /** Ungrouped attributes. */
  attributes: Attribute[];
  groups: AttributeGroup[];
  qa: QA[];
  /** TipTap JSON body. */
  content: unknown;
  /** Which template this note started from (for field hints). Older notes are recognised by their fields instead. */
  templateId?: string;
  pinned: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
  trashedAt?: number;
}

/** A note template is just a note skeleton. */
export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  attributes: Omit<Attribute, 'id'>[];
  groups: { name: string; attributes: Omit<Attribute, 'id'>[] }[];
  qa: Omit<QA, 'id' | 'answer'>[];
}

export interface Settings {
  id: 'settings';
  theme: 'light' | 'dark' | 'system';
  editorFont: 'serif' | 'sans' | 'mono';
  editorFontSize: number; // px
  editorWidth: number; // px
  focusMode: boolean;
}
