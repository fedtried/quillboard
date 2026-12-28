import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import { fileToDataUrl, imageSize } from '../../ui/imageUtils';
import type { MoodItem } from '../../data/visualTypes';

export const NOTE_COLORS = ['#fff3b0', '#ffd6e0', '#d4f0e2', '#d6e6ff', '#e9d9ff', '#ffe2c6'];
export interface Origin { x: number; y: number }

export const isTyping = (t: EventTarget | null): boolean => {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
};

export const modalOpen = () => !!document.querySelector('.modal-backdrop');
export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);

export async function touchBoard(id: string) { await db.moodBoards.update(id, { updatedAt: now() }); }

export async function createBoard(bookId: string, name: string): Promise<string> {
  const id = newId(); const t = now();
  await db.moodBoards.add({ id, bookId, name: name.trim() || 'Untitled board', createdAt: t, updatedAt: t });
  return id;
}
export async function renameBoard(id: string, name: string) {
  await db.moodBoards.update(id, { name: name.trim() || 'Untitled board', updatedAt: now() });
}
export async function duplicateBoard(id: string): Promise<string | null> {
  const b = await db.moodBoards.get(id);
  if (!b) return null;
  const items = await db.moodItems.where('boardId').equals(id).toArray();
  const nid = await createBoard(b.bookId, `${b.name} copy`);
  const t = now();
  await db.moodItems.bulkAdd(items.map((i) => ({ ...i, id: newId(), boardId: nid, createdAt: t })));
  return nid;
}
export async function deleteBoard(id: string) {
  await db.transaction('rw', db.moodBoards, db.moodItems, async () => {
    await db.moodItems.where('boardId').equals(id).delete();
    await db.moodBoards.delete(id);
  });
}

export const topZ = (items: MoodItem[]) => items.reduce((m, i) => Math.max(m, i.z), 0);

/** A free-ish spot: the visible top-left of the scroller, cascaded by how many items exist. */
export function freeSpot(items: MoodItem[], scroller: HTMLElement | null): Origin {
  const k = (items.length % 8) * 26;
  return { x: (scroller?.scrollLeft ?? 0) + 40 + k, y: (scroller?.scrollTop ?? 0) + 40 + k };
}

const base = (bookId: string, boardId: string) => ({ bookId, boardId, caption: '', createdAt: now() });

export async function addImages(bookId: string, boardId: string, files: File[], items: MoodItem[], origin: Origin): Promise<number> {
  const out: MoodItem[] = [];
  let z = topZ(items);
  for (const f of files) {
    try {
      const src = await fileToDataUrl(f, 1400);
      const { w: nw, h: nh } = await imageSize(src);
      const w = Math.min(320, nw);
      const h = Math.max(30, Math.round((w * nh) / nw));
      const k = out.length * 28;
      out.push({ ...base(bookId, boardId), id: newId(), kind: 'image', imageDataUrl: src, x: Math.round(origin.x + k), y: Math.round(origin.y + k), w, h, z: ++z });
    } catch { /* skip unreadable file */ }
  }
  if (out.length) { await db.moodItems.bulkAdd(out); await touchBoard(boardId); }
  return out.length;
}

export async function addNote(bookId: string, boardId: string, items: MoodItem[], origin: Origin): Promise<string> {
  const id = newId();
  await db.moodItems.add({ ...base(bookId, boardId), id, kind: 'text', text: '', color: NOTE_COLORS[items.length % NOTE_COLORS.length], x: origin.x, y: origin.y, w: 200, h: 160, z: topZ(items) + 1 });
  await touchBoard(boardId);
  return id;
}

export async function addColour(bookId: string, boardId: string, items: MoodItem[], origin: Origin, hex: string): Promise<string> {
  const id = newId();
  await db.moodItems.add({ ...base(bookId, boardId), id, kind: 'color', color: hex.toLowerCase(), x: origin.x, y: origin.y, w: 150, h: 170, z: topZ(items) + 1 });
  await touchBoard(boardId);
  return id;
}

export async function duplicateItem(item: MoodItem, items: MoodItem[]): Promise<string> {
  const id = newId();
  await db.moodItems.add({ ...item, id, x: item.x + 24, y: item.y + 24, z: topZ(items) + 1, createdAt: now() });
  await touchBoard(item.boardId);
  return id;
}
