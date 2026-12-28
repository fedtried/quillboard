import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import type { Note, Board } from '../data/types';

export interface NoteRef { note: Note; board: Board | undefined; name: string }

/** A friendly display name: the "Name" attribute if filled, else the title without a "Protagonist - " style prefix. */
export function displayName(n: Note): string {
  const attr = n.attributes.find((a) => a.key.toLowerCase() === 'name')?.value?.trim();
  if (attr) return attr;
  const t = n.title.trim();
  const i = t.indexOf(' - ');
  return (i > 0 ? t.slice(i + 3) : t).trim() || 'Untitled';
}

/** All live (not trashed) planning notes of a book with their board, sorted by name. */
export function useBookNotes(bookId: string): NoteRef[] {
  return useLiveQuery(async () => {
    const boards = await db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).toArray();
    const byId = new Map(boards.map((b) => [b.id, b]));
    if (!boards.length) return [];
    const notes = await db.notes.where('boardId').anyOf(boards.map((b) => b.id)).filter((n) => !n.trashedAt).toArray();
    return notes.map((note) => ({ note, board: byId.get(note.boardId), name: displayName(note) })).sort((a, b) => a.name.localeCompare(b.name));
  }, [bookId]) ?? [];
}

/** Route to open a note in the planning view. */
export const noteHref = (bookId: string, n: Note) => `/book/${bookId}/board/${n.boardId}/note/${n.id}`;

/** Does this note look like a character? Used to pre-select people for the web and story avatars. */
export function looksLikeCharacter(r: NoteRef): boolean {
  const b = r.board?.name.toLowerCase() ?? '';
  const t = r.note.title.toLowerCase();
  return /character|cast|people/.test(b) || /protagonist|antagonist|supporting|character/.test(t);
}
