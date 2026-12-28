// Repository functions: all writes to IndexedDB go through here so the
// manuscript, planning and export modules share one source of truth.
import { db } from './db';
import { newId, now, today } from './ids';
import { EMPTY_DOC, docWordCount } from './text';
import type { Book, Chapter, ChapterKind, Matter, Board, Folder, Note, NoteTemplate } from './types';
import type { VisualBackup } from './visualTypes';

// ---------- Books ----------
export async function createBook(partial: Partial<Book> = {}): Promise<Book> {
  const t = now();
  const book: Book = {
    id: newId(),
    title: 'Untitled book',
    author: '',
    language: 'en',
    createdAt: t,
    updatedAt: t,
    dailyGoal: 0,
    projectGoal: 0,
    ...partial,
  };
  await db.transaction('rw', db.books, db.chapters, db.boards, async () => {
    await db.books.add(book);
    // Default structure like a real manuscript: copyright + TOC up front, one chapter.
    await addChapter(book.id, 'copyright', 'front', 'Copyright');
    await addChapter(book.id, 'toc', 'front', 'Table of Contents');
    await addChapter(book.id, 'chapter', 'body', 'Chapter 1');
    await createBoard(book.id, 'Planning');
    await createBoard(book.id, 'Characters');
  });
  return book;
}

export async function updateBook(id: string, patch: Partial<Book>) {
  await db.books.update(id, { ...patch, updatedAt: now() });
}

export async function trashBook(id: string) {
  await db.books.update(id, { trashedAt: now() });
}
export async function restoreBook(id: string) {
  await db.books.update(id, { trashedAt: undefined });
}
export async function deleteBookForever(id: string) {
  await db.transaction('rw', [db.books, db.chapters, db.boards, db.folders, db.notes, db.writingDays, db.relations, db.webNodes, db.storyColumns, db.storyCards, db.maps, db.moodBoards, db.moodItems, db.guide], async () => {
    for (const t of [db.relations, db.webNodes, db.storyColumns, db.storyCards, db.maps, db.moodBoards, db.moodItems, db.guide]) await t.where('bookId').equals(id).delete();
    const boards = await db.boards.where('bookId').equals(id).toArray();
    for (const b of boards) {
      await db.folders.where('boardId').equals(b.id).delete();
      await db.notes.where('boardId').equals(b.id).delete();
    }
    await db.boards.where('bookId').equals(id).delete();
    await db.chapters.where('bookId').equals(id).delete();
    await db.writingDays.where('bookId').equals(id).delete();
    await db.books.delete(id);
  });
}

// ---------- Chapters ----------
export const CHAPTER_KIND_LABELS: Record<ChapterKind, string> = {
  chapter: 'Chapter',
  part: 'Part',
  copyright: 'Copyright',
  dedication: 'Dedication',
  epigraph: 'Epigraph',
  toc: 'Table of Contents',
  foreword: 'Foreword',
  preface: 'Preface',
  acknowledgments: 'Acknowledgments',
  prologue: 'Prologue',
  introduction: 'Introduction',
  conclusion: 'Conclusion',
  epilogue: 'Epilogue',
  afterword: 'Afterword',
  notes: 'Notes',
  'about-the-author': 'About the Author',
  'also-by': 'Also by',
  custom: 'Untitled',
};

export const FRONT_KINDS: ChapterKind[] = ['copyright', 'dedication', 'epigraph', 'toc', 'foreword', 'preface', 'acknowledgments'];
export const BODY_KINDS: ChapterKind[] = ['chapter', 'part', 'prologue', 'introduction', 'conclusion', 'epilogue', 'afterword'];
export const BACK_KINDS: ChapterKind[] = ['notes', 'about-the-author', 'also-by', 'acknowledgments'];

export async function addChapter(bookId: string, kind: ChapterKind, matter: Matter, title?: string): Promise<Chapter> {
  const siblings = await db.chapters.where('[bookId+matter]').equals([bookId, matter]).toArray();
  const live = siblings.filter((c) => !c.trashedAt);
  const t = now();
  let name = title ?? CHAPTER_KIND_LABELS[kind];
  if (!title && kind === 'chapter') {
    const n = live.filter((c) => c.kind === 'chapter').length + 1;
    name = `Chapter ${n}`;
  }
  const ch: Chapter = {
    id: newId(),
    bookId,
    kind,
    matter,
    title: name,
    content: EMPTY_DOC,
    wordCount: 0,
    order: live.length ? Math.max(...live.map((c) => c.order)) + 1 : 0,
    createdAt: t,
    updatedAt: t,
  };
  await db.chapters.add(ch);
  await db.books.update(bookId, { updatedAt: t });
  return ch;
}

export async function updateChapter(id: string, patch: Partial<Chapter>) {
  const ch = await db.chapters.get(id);
  if (!ch) return;
  const next: Partial<Chapter> = { ...patch, updatedAt: now() };
  if (patch.content !== undefined) {
    const wc = docWordCount(patch.content);
    next.wordCount = wc;
    await recordWriting(ch.bookId, ch.id, wc);
  }
  await db.chapters.update(id, next);
}

/** Persist the chapter order for a whole matter section. */
export async function reorderChapters(bookId: string, matter: Matter, orderedIds: string[]) {
  await db.transaction('rw', db.chapters, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.chapters.update(orderedIds[i], { matter, order: i });
    }
  });
  await db.books.update(bookId, { updatedAt: now() });
}

export async function trashChapter(id: string) {
  await db.chapters.update(id, { trashedAt: now() });
}
export async function restoreChapter(id: string) {
  // Re-append at the end of its matter so `order` never collides with live chapters.
  await db.transaction('rw', db.chapters, async () => {
    const ch = await db.chapters.get(id);
    if (!ch) return;
    const live = (await db.chapters.where('[bookId+matter]').equals([ch.bookId, ch.matter]).toArray()).filter((c) => !c.trashedAt && c.id !== id);
    const order = live.length ? Math.max(...live.map((c) => c.order)) + 1 : 0;
    await db.chapters.update(id, { trashedAt: undefined, order });
  });
}
export async function deleteChapterForever(id: string) {
  await db.chapters.delete(id);
}

export async function duplicateChapter(id: string) {
  const ch = await db.chapters.get(id);
  if (!ch) return;
  const t = now();
  await db.chapters.add({ ...ch, id: newId(), title: `${ch.title} (copy)`, order: ch.order + 0.5, createdAt: t, updatedAt: t });
}

// ---------- Writing timeline ----------
async function recordWriting(bookId: string, chapterId: string, newChapterWc: number) {
  const chapters = await db.chapters.where('bookId').equals(bookId).toArray();
  const total = chapters.filter((c) => !c.trashedAt).reduce((s, c) => s + (c.id === chapterId ? newChapterWc : c.wordCount), 0);
  const date = today();
  const id = `${bookId}:${date}`;
  const existing = await db.writingDays.get(id);
  if (existing) {
    // words = today's total minus the total at the start of the day (stored as total - words)
    const startOfDay = existing.total - existing.words;
    await db.writingDays.put({ ...existing, total, words: total - startOfDay });
  } else {
    // Start-of-day total = previous total (before this edit).
    const prev = chapters.filter((c) => !c.trashedAt).reduce((s, c) => s + c.wordCount, 0);
    await db.writingDays.put({ id, bookId, date, total, words: total - prev });
  }
}

// ---------- Boards / folders / notes ----------
export async function createBoard(bookId: string, name: string, icon?: string): Promise<Board> {
  const existing = await db.boards.where('bookId').equals(bookId).toArray();
  const t = now();
  const board: Board = {
    id: newId(),
    bookId,
    name,
    icon,
    order: existing.length ? Math.max(...existing.map((b) => b.order)) + 1 : 0,
    createdAt: t,
    updatedAt: t,
  };
  await db.boards.add(board);
  return board;
}
export async function updateBoard(id: string, patch: Partial<Board>) {
  await db.boards.update(id, { ...patch, updatedAt: now() });
}
export async function trashBoard(id: string) {
  await db.boards.update(id, { trashedAt: now() });
}
export async function restoreBoard(id: string) {
  await db.boards.update(id, { trashedAt: undefined });
}
export async function deleteBoardForever(id: string) {
  await db.transaction('rw', [db.boards, db.folders, db.notes], async () => {
    await db.folders.where('boardId').equals(id).delete();
    await db.notes.where('boardId').equals(id).delete();
    await db.boards.delete(id);
  });
}

export async function createFolder(boardId: string, parentId: string | null, name = 'New folder'): Promise<Folder> {
  const siblings = await db.folders.where('boardId').equals(boardId).filter((f) => f.parentId === parentId).toArray();
  const t = now();
  const folder: Folder = {
    id: newId(),
    boardId,
    parentId,
    name,
    order: siblings.length ? Math.max(...siblings.map((f) => f.order)) + 1 : 0,
    displayMode: 'grid',
    createdAt: t,
    updatedAt: t,
  };
  await db.folders.add(folder);
  return folder;
}
export async function updateFolder(id: string, patch: Partial<Folder>) {
  await db.folders.update(id, { ...patch, updatedAt: now() });
}
export async function trashFolder(id: string) {
  // Trash folder plus everything inside, recursively.
  const t = now();
  await db.transaction('rw', [db.folders, db.notes], async () => {
    const stack = [id];
    while (stack.length) {
      const fid = stack.pop()!;
      await db.folders.update(fid, { trashedAt: t });
      const notes = await db.notes.where('folderId').equals(fid).toArray();
      for (const n of notes) await db.notes.update(n.id, { trashedAt: t });
      const kids = await db.folders.where('parentId').equals(fid).toArray();
      stack.push(...kids.map((k) => k.id));
    }
  });
}
export async function restoreFolder(id: string) {
  // Mirror trashFolder: restore the folder plus descendants trashed at the same instant.
  await db.transaction('rw', [db.folders, db.notes], async () => {
    const root = await db.folders.get(id);
    if (!root) return;
    const t = root.trashedAt;
    await db.folders.update(id, { trashedAt: undefined });
    if (t === undefined) return;
    const stack = [id];
    while (stack.length) {
      const fid = stack.pop()!;
      const notes = await db.notes.where('folderId').equals(fid).toArray();
      for (const n of notes) if (n.trashedAt === t) await db.notes.update(n.id, { trashedAt: undefined });
      const kids = await db.folders.where('parentId').equals(fid).toArray();
      for (const k of kids) if (k.trashedAt === t) { await db.folders.update(k.id, { trashedAt: undefined }); stack.push(k.id); }
    }
  });
}
export async function deleteFolderForever(id: string) {
  await db.transaction('rw', [db.folders, db.notes], async () => {
    const stack = [id];
    while (stack.length) {
      const fid = stack.pop()!;
      await db.notes.where('folderId').equals(fid).delete();
      const kids = await db.folders.where('parentId').equals(fid).toArray();
      stack.push(...kids.map((k) => k.id));
      await db.folders.delete(fid);
    }
  });
}

export async function createNote(boardId: string, folderId: string | null, template?: NoteTemplate, title = 'New note'): Promise<Note> {
  const siblings = await db.notes.where('boardId').equals(boardId).filter((n) => n.folderId === folderId).toArray();
  const t = now();
  const note: Note = {
    id: newId(),
    boardId,
    folderId,
    title: template ? template.name : title,
    description: '',
    attributes: (template?.attributes ?? []).map((a) => ({ ...a, id: newId() })),
    groups: (template?.groups ?? []).map((g) => ({ id: newId(), name: g.name, attributes: g.attributes.map((a) => ({ ...a, id: newId() })) })),
    qa: (template?.qa ?? []).map((q) => ({ id: newId(), question: q.question, answer: '' })),
    content: EMPTY_DOC,
    templateId: template?.id,
    pinned: false,
    order: siblings.length ? Math.max(...siblings.map((n) => n.order)) + 1 : 0,
    createdAt: t,
    updatedAt: t,
  };
  await db.notes.add(note);
  return note;
}
export async function updateNote(id: string, patch: Partial<Note>) {
  await db.notes.update(id, { ...patch, updatedAt: now() });
}
export async function trashNote(id: string) {
  await db.notes.update(id, { trashedAt: now(), pinned: false });
}
export async function restoreNote(id: string) {
  await db.notes.update(id, { trashedAt: undefined });
}
export async function deleteNoteForever(id: string) {
  await db.notes.delete(id);
}
export async function duplicateNote(id: string) {
  const n = await db.notes.get(id);
  if (!n) return;
  const t = now();
  await db.notes.add({ ...n, id: newId(), title: `${n.title} (copy)`, pinned: false, order: n.order + 0.5, createdAt: t, updatedAt: t });
}
export async function moveNote(id: string, boardId: string, folderId: string | null) {
  await db.notes.update(id, { boardId, folderId, updatedAt: now() });
}
export async function moveFolder(id: string, boardId: string, parentId: string | null) {
  // Descendant folders and notes carry boardId too; keep them with the folder.
  await db.transaction('rw', [db.folders, db.notes], async () => {
    await db.folders.update(id, { boardId, parentId, updatedAt: now() });
    const stack = [id];
    while (stack.length) {
      const fid = stack.pop()!;
      await db.notes.where('folderId').equals(fid).modify({ boardId });
      const kids = await db.folders.where('parentId').equals(fid).toArray();
      for (const k of kids) { if (k.boardId !== boardId) await db.folders.update(k.id, { boardId }); stack.push(k.id); }
    }
  });
}

// ---------- Backup ----------
export async function exportBackup(bookId: string) {
  const book = await db.books.get(bookId);
  const chapters = await db.chapters.where('bookId').equals(bookId).toArray();
  const boards = await db.boards.where('bookId').equals(bookId).toArray();
  const boardIds = boards.map((b) => b.id);
  const folders = await db.folders.where('boardId').anyOf(boardIds).toArray();
  const notes = await db.notes.where('boardId').anyOf(boardIds).toArray();
  const writingDays = await db.writingDays.where('bookId').equals(bookId).toArray();
  const visual: VisualBackup = {
    relations: await db.relations.where('bookId').equals(bookId).toArray(),
    webNodes: await db.webNodes.where('bookId').equals(bookId).toArray(),
    storyColumns: await db.storyColumns.where('bookId').equals(bookId).toArray(),
    storyCards: await db.storyCards.where('bookId').equals(bookId).toArray(),
    maps: await db.maps.where('bookId').equals(bookId).toArray(),
    moodBoards: await db.moodBoards.where('bookId').equals(bookId).toArray(),
    moodItems: await db.moodItems.where('bookId').equals(bookId).toArray(),
  };
  const guide = await db.guide.where('bookId').equals(bookId).toArray();
  return { version: 1, book, chapters, boards, folders, notes, writingDays, visual, guide };
}

export async function importBackup(data: Awaited<ReturnType<typeof exportBackup>>) {
  if (!data?.book) throw new Error('Not a Quillboard backup');
  // Re-key everything so an import never collides with an existing book.
  const map = new Map<string, string>();
  const re = (id: string) => {
    if (!map.has(id)) map.set(id, newId());
    return map.get(id)!;
  };
  const bookId = re(data.book.id);
  const v: Partial<VisualBackup> = data.visual ?? {};
  const reOpt = (id?: string | null) => (id ? re(id) : id);
  await db.transaction('rw', [db.books, db.chapters, db.boards, db.folders, db.notes, db.writingDays, db.relations, db.webNodes, db.storyColumns, db.storyCards, db.maps, db.moodBoards, db.moodItems, db.guide], async () => {
    await db.books.add({ ...data.book!, id: bookId, title: `${data.book!.title} (imported)`, trashedAt: undefined });
    for (const c of data.chapters) await db.chapters.add({ ...c, id: re(c.id), bookId });
    for (const b of data.boards) await db.boards.add({ ...b, id: re(b.id), bookId });
    for (const f of data.folders) await db.folders.add({ ...f, id: re(f.id), boardId: re(f.boardId), parentId: f.parentId ? re(f.parentId) : null });
    for (const n of data.notes) await db.notes.add({ ...n, id: re(n.id), boardId: re(n.boardId), folderId: n.folderId ? re(n.folderId) : null });
    for (const w of data.writingDays) await db.writingDays.add({ ...w, id: `${bookId}:${w.date}`, bookId });
    // Visual tools (absent in older backups). Note and chapter ids inside them are re-keyed to match.
    for (const r of v.relations ?? []) await db.relations.add({ ...r, id: re(r.id), bookId, fromId: re(r.fromId), toId: re(r.toId) });
    for (const n of v.webNodes ?? []) await db.webNodes.add({ ...n, id: `${bookId}:${re(n.noteId)}`, bookId, noteId: re(n.noteId) });
    for (const c of v.storyColumns ?? []) await db.storyColumns.add({ ...c, id: re(c.id), bookId });
    for (const c of v.storyCards ?? []) await db.storyCards.add({ ...c, id: re(c.id), bookId, columnId: re(c.columnId), noteId: reOpt(c.noteId), chapterId: reOpt(c.chapterId), characterIds: (c.characterIds ?? []).map(re) });
    for (const m of v.maps ?? []) await db.maps.add({ ...m, id: re(m.id), bookId, pins: (m.pins ?? []).map((p) => ({ ...p, id: re(p.id), noteId: reOpt(p.noteId) })), strokes: (m.strokes ?? []).map((st) => ({ ...st, id: re(st.id) })) });
    for (const b of v.moodBoards ?? []) await db.moodBoards.add({ ...b, id: re(b.id), bookId });
    for (const g of data.guide ?? []) await db.guide.add({ ...g, id: `${bookId}:${g.lessonId}`, bookId, bindings: Object.fromEntries(Object.entries(g.bindings ?? {}).map(([k, id]) => [k, id ? re(id) : id])) });
    for (const i of v.moodItems ?? []) await db.moodItems.add({ ...i, id: re(i.id), bookId, boardId: re(i.boardId), noteId: reOpt(i.noteId) });
  });
  return bookId;
}
