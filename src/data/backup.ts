// Auto-backup engine: mirrors each book into a user-chosen folder using the
// File System Access API (Chrome / Edge).
import Dexie from 'dexie';
import { create } from 'zustand';
import { db } from './db';
import { exportBackup } from './repo';
import { docToMarkdown } from '../export/docToHtml';
import { slug, sortChapters } from '../export/assemble';
import type { Board, Chapter, Note } from './types';

export type BackupData = Awaited<ReturnType<typeof exportBackup>>;

export interface BackupStatus {
  state: 'off' | 'idle' | 'saving' | 'saved' | 'error' | 'needs-permission';
  lastSavedAt?: number;
  folderName?: string;
  error?: string;
  /** True once initBackup() has finished reading the stored handle. */
  ready: boolean;
}

export const backupStatus = create<BackupStatus>(() => ({ state: 'off', ready: false }));
const setStatus = (patch: Partial<BackupStatus>) => backupStatus.setState(patch);

export interface FoundBackup {
  folderName: string;
  title: string;
  author: string;
  updatedAt: number;
  chapterCount: number;
  wordCount: number;
  json: BackupData;
}

const HANDLE_KEY = 'backupDir';
const LAST_KEY = 'qb-backup-last';
const DEBOUNCE_MS = 3000;
const HISTORY_KEEP = 30;

export function isFsAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

// ---------- Handle storage ----------
let currentHandle: FileSystemDirectoryHandle | null = null;
/** True when we hold a folder with granted permission, i.e. writes are allowed. */
let active = false;

export async function getBackupFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    return (await db.handles.get(HANDLE_KEY))?.handle ?? null;
  } catch {
    return null;
  }
}

export async function forgetBackupFolder(): Promise<void> {
  active = false;
  currentHandle = null;
  for (const t of timers.values()) window.clearTimeout(t);
  timers.clear();
  try { await db.handles.delete(HANDLE_KEY); } catch { /* ignore */ }
  setStatus({ state: 'off', folderName: undefined, error: undefined });
}

export async function ensurePermission(handle: FileSystemDirectoryHandle, { request }: { request: boolean }): Promise<boolean> {
  try {
    const opts = { mode: 'readwrite' as const };
    if ((await handle.queryPermission(opts)) === 'granted') return true;
    if (request) return (await handle.requestPermission(opts)) === 'granted';
  } catch { /* fall through */ }
  return false;
}

export async function chooseBackupFolder(): Promise<FileSystemDirectoryHandle | null> {
  if (!isFsAccessSupported()) throw new Error('This browser cannot access folders. Use Chrome or Edge.');
  let handle: FileSystemDirectoryHandle;
  try {
    handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'quillboard-backup' });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null;
    throw new Error(explain(e));
  }
  await db.handles.put({ id: HANDLE_KEY, handle });
  currentHandle = handle;
  active = true;
  setStatus({ state: 'idle', folderName: handle.name, error: undefined });
  void backupAllBooks().catch(() => { /* status already set */ });
  return handle;
}

let initPromise: Promise<void> | null = null;
export function initBackup(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const last = Number(localStorage.getItem(LAST_KEY)) || undefined;
      if (!isFsAccessSupported()) { setStatus({ ready: true, state: 'off' }); return; }
      const handle = await getBackupFolder();
      if (!handle) { setStatus({ ready: true, state: 'off' }); return; }
      currentHandle = handle;
      if (await ensurePermission(handle, { request: false })) {
        active = true;
        setStatus({ ready: true, state: 'idle', folderName: handle.name, lastSavedAt: last });
      } else {
        active = false;
        setStatus({ ready: true, state: 'needs-permission', folderName: handle.name, lastSavedAt: last });
      }
    })();
  }
  return initPromise;
}

/** Must be called from a user gesture. */
export async function reenableBackup(): Promise<boolean> {
  const handle = currentHandle ?? (await getBackupFolder());
  if (!handle) { setStatus({ state: 'off' }); return false; }
  currentHandle = handle;
  if (!(await ensurePermission(handle, { request: true }))) {
    setStatus({ state: 'needs-permission', folderName: handle.name });
    return false;
  }
  active = true;
  setStatus({ state: 'idle', folderName: handle.name, error: undefined });
  void backupAllBooks().catch(() => { /* status already set */ });
  return true;
}

// ---------- Errors ----------
function explain(e: unknown): string {
  if (e instanceof DOMException) {
    if (e.name === 'NotFoundError') return 'The backup folder was moved or deleted. Choose a folder again.';
    if (e.name === 'NotAllowedError' || e.name === 'SecurityError') return 'Permission to the backup folder was lost.';
    if (e.name === 'QuotaExceededError') return 'The disk is full.';
    if (e.name === 'NoModificationAllowedError') return 'A backup file is locked by another program.';
  }
  return e instanceof Error ? e.message : String(e);
}

class BackupError extends Error {
  needsPermission: boolean;
  constructor(e: unknown) {
    super(`Backup failed: ${explain(e)}`);
    this.needsPermission = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
  }
}

// ---------- File helpers ----------
async function writeIfChanged(dir: FileSystemDirectoryHandle, name: string, text: string) {
  try {
    const existing = await (await dir.getFileHandle(name)).getFile();
    if (existing.size === new Blob([text]).size && (await existing.text()) === text) return;
  } catch { /* new file */ }
  const fh = await dir.getFileHandle(name, { create: true });
  const w = await fh.createWritable();
  try {
    await w.write(text);
    await w.close();
  } catch (e) {
    try { await w.abort(); } catch { /* ignore */ }
    throw e;
  }
}

async function listNames(dir: FileSystemDirectoryHandle, kind: 'file' | 'directory'): Promise<string[]> {
  const out: string[] = [];
  for await (const [name, h] of dir.entries()) if (h.kind === kind) out.push(name);
  return out;
}

async function pruneFiles(dir: FileSystemDirectoryHandle, keep: Set<string>, ext: string) {
  for (const n of await listNames(dir, 'file')) {
    if (n.endsWith(ext) && !keep.has(n)) await dir.removeEntry(n).catch(() => undefined);
  }
}

function uniqueName(base: string, used: Set<string>, ext: string): string {
  let n = `${base}${ext}`;
  for (let i = 2; used.has(n); i++) n = `${base}-${i}${ext}`;
  used.add(n);
  return n;
}

// ---------- Markdown ----------
function chapterToMd(c: Chapter): string {
  const parts = [`# ${c.title || 'Untitled'}`];
  if (c.subtitle) parts.push(`*${c.subtitle}*`);
  const body = docToMarkdown(c.content);
  if (body) parts.push(body);
  return parts.join('\n\n') + '\n';
}

function noteToMd(n: Note): string {
  const parts = [`# ${n.title || 'Untitled'}`];
  if (n.description?.trim()) parts.push(n.description.trim());
  if (n.attributes.length) parts.push(n.attributes.map((a) => `- **${a.key}:** ${a.value}`).join('\n'));
  for (const g of n.groups) {
    parts.push(`### ${g.name}\n\n${g.attributes.map((a) => `- **${a.key}:** ${a.value}`).join('\n')}`.trimEnd());
  }
  for (const q of n.qa) parts.push(`**Q: ${q.question}**\n\n${q.answer}`);
  const body = docToMarkdown(n.content);
  if (body) parts.push(body);
  return parts.join('\n\n') + '\n';
}

// ---------- Writing a book ----------
export async function writeBookBackup(bookId: string): Promise<void> {
  const root = currentHandle ?? (await getBackupFolder());
  if (!root) throw new Error('No backup folder selected.');
  try {
    const data = await exportBackup(bookId);
    const book = data.book;
    if (!book) return;
    const idPart = bookId.slice(0, 6);
    const dirName = `${slug(book.title)}-${idPart}`;
    const dir = await root.getDirectoryHandle(dirName, { create: true });

    // Remove a stale folder left by a previous title.
    for (const n of await listNames(root, 'directory')) {
      if (n !== dirName && n.endsWith(`-${idPart}`)) await root.removeEntry(n, { recursive: true }).catch(() => undefined);
    }

    const json = JSON.stringify(data, null, 2);
    await writeIfChanged(dir, 'book.json', json);

    // Manuscript
    const ms = await dir.getDirectoryHandle('manuscript', { create: true });
    const sorted = sortChapters(data.chapters);
    const ordered = [...sorted.front, ...sorted.body, ...sorted.back];
    const keepMs = new Set<string>();
    const used = new Set<string>();
    for (let i = 0; i < ordered.length; i++) {
      const c = ordered[i];
      const name = uniqueName(`${String(i + 1).padStart(2, '0')}-${slug(c.title)}`, used, '.md');
      keepMs.add(name);
      await writeIfChanged(ms, name, chapterToMd(c));
    }
    await pruneFiles(ms, keepMs, '.md');

    // Notes
    const notesDir = await dir.getDirectoryHandle('notes', { create: true });
    const liveBoards: Board[] = data.boards.filter((b) => !b.trashedAt);
    const boardDirs = new Set<string>();
    const usedBoards = new Set<string>();
    for (const b of liveBoards) {
      const bName = uniqueName(slug(b.name), usedBoards, '');
      boardDirs.add(bName);
      const bd = await notesDir.getDirectoryHandle(bName, { create: true });
      const keep = new Set<string>();
      const usedNotes = new Set<string>();
      const folderTrashed = new Set(data.folders.filter((f) => f.trashedAt).map((f) => f.id));
      for (const n of data.notes.filter((x) => x.boardId === b.id && !x.trashedAt && !(x.folderId && folderTrashed.has(x.folderId)))) {
        const name = uniqueName(slug(n.title), usedNotes, '.md');
        keep.add(name);
        await writeIfChanged(bd, name, noteToMd(n));
      }
      await pruneFiles(bd, keep, '.md');
    }
    for (const n of await listNames(notesDir, 'directory')) {
      if (!boardDirs.has(n)) await notesDir.removeEntry(n, { recursive: true }).catch(() => undefined);
    }

    // History: one snapshot per day, newest 30 kept.
    const hist = await dir.getDirectoryHandle('history', { create: true });
    const d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await writeIfChanged(hist, `book-${day}.json`, json);
    const snaps = (await listNames(hist, 'file')).filter((n) => /^book-.*\.json$/.test(n)).sort();
    for (const old of snaps.slice(0, Math.max(0, snaps.length - HISTORY_KEEP))) await hist.removeEntry(old).catch(() => undefined);
  } catch (e) {
    throw new BackupError(e);
  }
}

// ---------- Scheduler ----------
const timers = new Map<string, number>();
let chain: Promise<void> = Promise.resolve();

function runBackup(bookId: string): Promise<void> {
  const job = chain.then(async () => {
    if (!active) return;
    setStatus({ state: 'saving', error: undefined });
    try {
      await writeBookBackup(bookId);
      const t = Date.now();
      try { localStorage.setItem(LAST_KEY, String(t)); } catch { /* ignore */ }
      if (backupStatus.getState().state === 'saving') setStatus({ state: 'saved', lastSavedAt: t });
      else setStatus({ lastSavedAt: t });
    } catch (e) {
      if (e instanceof BackupError && e.needsPermission) {
        active = false;
        setStatus({ state: 'needs-permission', error: e.message });
      } else {
        setStatus({ state: 'error', error: e instanceof Error ? e.message : String(e) });
      }
      throw e;
    }
  });
  chain = job.catch(() => undefined);
  return job;
}

export function scheduleBackup(bookId: string) {
  if (!active) return;
  window.clearTimeout(timers.get(bookId));
  timers.set(bookId, window.setTimeout(() => {
    timers.delete(bookId);
    void runBackup(bookId).catch(() => undefined);
  }, DEBOUNCE_MS));
}

/** Run any pending debounced backups right now (best effort, not awaited). */
export function flushBackups() {
  for (const [id, t] of [...timers]) {
    window.clearTimeout(t);
    timers.delete(id);
    void runBackup(id).catch(() => undefined);
  }
}

export async function backupBookNow(bookId: string): Promise<void> {
  window.clearTimeout(timers.get(bookId));
  timers.delete(bookId);
  await runBackup(bookId);
}

export async function backupAllBooks(): Promise<number> {
  const books = await db.books.filter((b) => !b.trashedAt).toArray();
  let n = 0;
  for (const b of books) { await runBackup(b.id); n++; }
  return n;
}

// ---------- Change watcher ----------
let watching = false;
const boardToBook = new Map<string, string>();

function scheduleForBoard(boardId: string | undefined) {
  if (!boardId || !active) return;
  const known = boardToBook.get(boardId);
  if (known) { scheduleBackup(known); return; }
  void Dexie.ignoreTransaction(async () => {
    try {
      const b = await db.boards.get(boardId);
      if (b) { boardToBook.set(boardId, b.bookId); scheduleBackup(b.bookId); }
    } catch { /* ignore */ }
  });
}

export function startBackupWatcher() {
  if (watching) return;
  watching = true;
  const safe = (fn: () => void) => { try { fn(); } catch { /* never throw into Dexie */ } };

  void db.boards.toArray().then((bs) => bs.forEach((b) => boardToBook.set(b.id, b.bookId))).catch(() => undefined);

  type Row = { boardId?: string };
  db.chapters.hook('creating', (_k, obj) => safe(() => scheduleBackup(obj.bookId)));
  db.chapters.hook('updating', (_m, _k, obj) => { safe(() => scheduleBackup((obj as Chapter).bookId)); });
  db.chapters.hook('deleting', (_k, obj) => safe(() => scheduleBackup((obj as Chapter).bookId)));

  db.books.hook('creating', (k) => safe(() => scheduleBackup(String(k))));
  db.books.hook('updating', (_m, k) => { safe(() => scheduleBackup(String(k))); });
  db.books.hook('deleting', (k) => safe(() => scheduleBackup(String(k))));

  db.boards.hook('creating', (_k, obj) => safe(() => { boardToBook.set(obj.id, obj.bookId); scheduleBackup(obj.bookId); }));
  db.boards.hook('updating', (_m, _k, obj) => { safe(() => scheduleBackup((obj as Board).bookId)); });
  db.boards.hook('deleting', (_k, obj) => safe(() => { scheduleBackup((obj as Board).bookId); boardToBook.delete((obj as Board).id); }));

  for (const t of [db.notes, db.folders] as const) {
    t.hook('creating', (_k, obj) => safe(() => scheduleForBoard(obj.boardId)));
    t.hook('updating', (mods, _k, obj) => {
      safe(() => {
        scheduleForBoard((obj as Row).boardId);
        const nb = (mods as Row).boardId;
        if (nb) scheduleForBoard(nb);
      });
    });
    t.hook('deleting', (_k, obj) => safe(() => scheduleForBoard((obj as Row).boardId)));
  }

  // Visual tools: every row carries bookId directly.
  for (const t of [db.relations, db.webNodes, db.storyColumns, db.storyCards, db.maps, db.moodBoards, db.moodItems, db.guide] as const) {
    t.hook('creating', (_k, obj) => safe(() => scheduleBackup((obj as { bookId: string }).bookId)));
    t.hook('updating', (_m, _k, obj) => { safe(() => scheduleBackup((obj as { bookId: string }).bookId)); });
    t.hook('deleting', (_k, obj) => safe(() => scheduleBackup((obj as { bookId: string }).bookId)));
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushBackups(); });
  window.addEventListener('pagehide', flushBackups);
}

// ---------- Restore ----------
export async function restoreFromBackupFolder(): Promise<FoundBackup[]> {
  const root = currentHandle ?? (await getBackupFolder());
  if (!root) throw new Error('No backup folder selected.');
  if (!(await ensurePermission(root, { request: true }))) throw new Error('Permission to the backup folder was denied.');
  const found: FoundBackup[] = [];
  try {
    for await (const [name, h] of root.entries()) {
      if (h.kind !== 'directory') continue;
      try {
        const fh = await (h as FileSystemDirectoryHandle).getFileHandle('book.json');
        const json = JSON.parse(await (await fh.getFile()).text()) as BackupData;
        if (!json?.book || !Array.isArray(json.chapters)) continue;
        const live = json.chapters.filter((c) => !c.trashedAt);
        found.push({
          folderName: name,
          title: json.book.title,
          author: json.book.author,
          updatedAt: json.book.updatedAt,
          chapterCount: live.length,
          wordCount: live.reduce((n, c) => n + (c.wordCount || 0), 0),
          json,
        });
      } catch { /* not a book folder */ }
    }
  } catch (e) {
    throw new Error(explain(e));
  }
  return found.sort((a, b) => b.updatedAt - a.updatedAt);
}
