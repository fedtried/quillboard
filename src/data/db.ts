import Dexie, { type Table } from 'dexie';
import type { Book, Chapter, WritingDay, Board, Folder, Note, Settings } from './types';
import type { GuideProgress } from '../guide/types';
import type { Relation, WebNode, StoryColumn, StoryCard, MapDoc, MoodBoard, MoodItem } from './visualTypes';

/** Persisted FileSystemHandle (e.g. the backup folder). */
export interface StoredHandle { id: string; handle: FileSystemDirectoryHandle }

export class QuillDB extends Dexie {
  books!: Table<Book, string>;
  chapters!: Table<Chapter, string>;
  writingDays!: Table<WritingDay, string>;
  boards!: Table<Board, string>;
  folders!: Table<Folder, string>;
  notes!: Table<Note, string>;
  settings!: Table<Settings, string>;
  handles!: Table<StoredHandle, string>;
  relations!: Table<Relation, string>;
  webNodes!: Table<WebNode, string>;
  storyColumns!: Table<StoryColumn, string>;
  storyCards!: Table<StoryCard, string>;
  maps!: Table<MapDoc, string>;
  moodBoards!: Table<MoodBoard, string>;
  moodItems!: Table<MoodItem, string>;
  guide!: Table<GuideProgress, string>;

  constructor() {
    super('quillboard');
    this.version(1).stores({
      books: 'id, updatedAt, trashedAt',
      chapters: 'id, bookId, [bookId+matter], order, trashedAt',
      writingDays: 'id, bookId, date',
      boards: 'id, bookId, order, trashedAt',
      folders: 'id, boardId, parentId, order, trashedAt',
      notes: 'id, boardId, folderId, pinned, order, trashedAt',
      settings: 'id',
    });
    this.version(2).stores({
      handles: 'id',
    });
    // Version 3 only ADDS tables for the visual tools. Existing tables and rows are untouched.
    this.version(3).stores({
      relations: 'id, bookId, fromId, toId',
      webNodes: 'id, bookId, noteId',
      storyColumns: 'id, bookId, order',
      storyCards: 'id, bookId, columnId, order',
      maps: 'id, bookId',
      moodBoards: 'id, bookId',
      moodItems: 'id, bookId, boardId',
    });
    // Version 4 only ADDS the guided-path progress table.
    this.version(4).stores({ guide: 'id, bookId' });
  }
}

export const db = new QuillDB();

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  theme: 'system',
  editorFont: 'serif',
  editorFontSize: 19,
  editorWidth: 720,
  focusMode: false,
};

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('settings')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<Settings>) {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: 'settings' });
}
