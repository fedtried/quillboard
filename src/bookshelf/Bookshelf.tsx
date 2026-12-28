import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { saveAs } from 'file-saver';
import { BookOpen, HardDrive, RefreshCw, ChevronDown, ChevronRight, MoreHorizontal, Moon, Plus, Sun, Upload, X } from 'lucide-react';
import { db } from '../data/db';
import { createBook, deleteBookForever, exportBackup, importBackup, restoreBook, trashBook, updateBook } from '../data/repo';
import type { Book } from '../data/types';
import { useSettings } from '../shell/useSettings';
import { Confirm, Dropdown, Modal, toast } from '../ui';
import { BackupModal } from '../shell/BackupModal';
import UpdateModal, { useInstalledVersion } from '../shell/UpdateModal';
import { backupStatus, chooseBackupFolder, initBackup, isFsAccessSupported, startBackupWatcher } from '../data/backup';
import '../shell/backup.css';
import './bookshelf.css';

const GRADIENTS: [string, string][] = [
  ['#3b4a6b', '#1f2a44'], ['#7a3e48', '#3d1f2a'], ['#2f6b5e', '#173a34'], ['#8a6a2f', '#4a3513'],
  ['#5b3f7a', '#2d1f44'], ['#2f5f8a', '#14304a'], ['#7a4a2f', '#3f2213'], ['#44634a', '#202f25'],
];
const LANGS = [['en', 'English'], ['en-GB', 'English (UK)'], ['de', 'German'], ['fr', 'French'], ['es', 'Spanish'], ['it', 'Italian'], ['pt', 'Portuguese'], ['nl', 'Dutch']];

function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'book';

function relTime(ts: number) {
  const s = Math.round((Date.now() - ts) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (s < 60) return 'just now';
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
  if (s < 86400 * 30) return rtf.format(-Math.floor(s / 86400), 'day');
  return new Date(ts).toLocaleDateString();
}

function Cover({ book }: { book: Pick<Book, 'title' | 'author' | 'coverDataUrl'> }) {
  if (book.coverDataUrl) return <div className="bs-cover"><img src={book.coverDataUrl} alt="" /></div>;
  const [a, b] = GRADIENTS[hash(book.title || 'x') % GRADIENTS.length];
  return (
    <div className="bs-cover bs-gen" style={{ background: `linear-gradient(155deg, ${a}, ${b})` }}>
      <div className="bs-gen-title">{book.title || 'Untitled'}</div>
      <div className="bs-gen-rule" />
      <div className="bs-gen-author">{book.author}</div>
    </div>
  );
}

function BookCard({ book, onEdit, onTrash }: { book: Book; onEdit: () => void; onTrash: () => void }) {
  const words = useLiveQuery(
    async () => (await db.chapters.where('bookId').equals(book.id).filter((c) => !c.trashedAt).toArray()).reduce((n, c) => n + (c.wordCount || 0), 0),
    [book.id],
  );
  return (
    <div className="bs-card">
      <Link to={`/book/${book.id}`} className="bs-card-link" title={`Open ${book.title}`}>
        <Cover book={book} />
        <div className="bs-title">{book.title}</div>
        <div className="bs-author">{book.author || 'Unknown author'}</div>
        <div className="bs-meta">{(words ?? 0).toLocaleString()} words · {relTime(book.updatedAt)}</div>
      </Link>
      <div className="bs-menu">
        <Dropdown align="right" trigger={(open) => (
          <button className="icon-btn bs-menu-btn" title="Book actions" aria-label="Book actions" onClick={open}><MoreHorizontal size={16} /></button>
        )}>
          {(close) => (
            <>
              <button className="menu-item" onClick={() => { close(); onEdit(); }}>Book details…</button>
              <button className="menu-item" onClick={async () => {
                close();
                try {
                  const data = await exportBackup(book.id);
                  saveAs(new Blob([JSON.stringify(data)], { type: 'application/json' }), `${slug(book.title)}.json`);
                } catch (e) { toast((e as Error).message); }
              }}>Export backup (.json)</button>
              <div className="menu-sep" />
              <button className="menu-item danger" onClick={() => { close(); onTrash(); }}>Move to trash</button>
            </>
          )}
        </Dropdown>
      </div>
    </div>
  );
}

function DetailsModal({ book, onClose }: { book?: Book; onClose: () => void }) {
  const navigate = useNavigate();
  const known = LANGS.some(([c]) => c === book?.language);
  const [title, setTitle] = useState(book?.title ?? '');
  const [subtitle, setSubtitle] = useState(book?.subtitle ?? '');
  const [author, setAuthor] = useState(book?.author ?? '');
  const [lang, setLang] = useState(book ? (known ? book.language : 'other') : 'en');
  const [customLang, setCustomLang] = useState(book && !known ? book.language : '');
  const [cover, setCover] = useState<string | undefined>(book?.coverDataUrl);
  const [daily, setDaily] = useState(String(book?.dailyGoal ?? 0));
  const [project, setProject] = useState(String(book?.projectGoal ?? 0));
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickCover = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setCover(String(r.result));
    r.readAsDataURL(f);
  };

  const save = async () => {
    if (!title.trim() || busy) return;
    setBusy(true);
    const patch = {
      title: title.trim(), subtitle: subtitle.trim() || undefined, author: author.trim(),
      language: lang === 'other' ? customLang.trim() || 'en' : lang,
      coverDataUrl: cover,
      dailyGoal: Math.max(0, Math.floor(Number(daily) || 0)),
      projectGoal: Math.max(0, Math.floor(Number(project) || 0)),
    };
    try {
      if (book) { await updateBook(book.id, patch); onClose(); }
      else { const b = await createBook(patch); onClose(); navigate(`/book/${b.id}`); }
    } catch (e) { toast((e as Error).message); setBusy(false); }
  };

  return (
    <Modal title={book ? 'Book details' : 'New book'} onClose={onClose} footer={
      <>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!title.trim() || busy} onClick={save}>{book ? 'Save' : 'Create book'}</button>
      </>
    }>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="bs-form-grid">
          <div className="bs-cover-edit">
            <Cover book={{ title, author, coverDataUrl: cover }} />
            <div className="row" style={{ marginTop: 8, justifyContent: 'center' }}>
              <button type="button" className="btn sm" onClick={() => fileRef.current?.click()}>{cover ? 'Replace' : 'Upload cover'}</button>
              {cover && <button type="button" className="icon-btn" title="Remove cover" aria-label="Remove cover" onClick={() => setCover(undefined)}><X size={14} /></button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pickCover(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          <div>
            <div className="field"><label htmlFor="bs-title">Title *</label><input id="bs-title" className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="field"><label htmlFor="bs-sub">Subtitle</label><input id="bs-sub" className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></div>
            <div className="field"><label htmlFor="bs-author">Author</label><input id="bs-author" className="input" value={author} onChange={(e) => setAuthor(e.target.value)} /></div>
            <div className="field">
              <label htmlFor="bs-lang">Language</label>
              <select id="bs-lang" className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
                {LANGS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                <option value="other">Other…</option>
              </select>
              {lang === 'other' && <input className="input" style={{ marginTop: 6 }} placeholder="BCP-47 code, e.g. sv" aria-label="Language code" value={customLang} onChange={(e) => setCustomLang(e.target.value)} />}
            </div>
            <div className="bs-two">
              <div className="field"><label htmlFor="bs-daily">Daily word goal</label><input id="bs-daily" className="input" type="number" min={0} value={daily} onChange={(e) => setDaily(e.target.value)} /></div>
              <div className="field"><label htmlFor="bs-proj">Project word goal</label><input id="bs-proj" className="input" type="number" min={0} value={project} onChange={(e) => setProject(e.target.value)} /></div>
            </div>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export default function Bookshelf() {
  const navigate = useNavigate();
  const [, save] = useSettings();
  const books = useLiveQuery(() => db.books.filter((b) => !b.trashedAt).reverse().sortBy('updatedAt'), []);
  const trashed = useLiveQuery(() => db.books.filter((b) => !!b.trashedAt).reverse().sortBy('trashedAt'), []);
  const [modal, setModal] = useState<{ book?: Book } | null>(null);
  const [toTrash, setToTrash] = useState<Book | null>(null);
  const [toDelete, setToDelete] = useState<Book | null>(null);
  const [trashOpen, setTrashOpen] = useState(true);
  const importRef = useRef<HTMLInputElement>(null);
  const [backupsOpen, setBackupsOpen] = useState(false);
  const installed = useInstalledVersion();
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const bk = backupStatus();
  const [nudgeGone, setNudgeGone] = useState(() => { try { return !!localStorage.getItem('qb-backup-nudge-dismissed'); } catch { return false; } });
  useEffect(() => { void initBackup(); startBackupWatcher(); }, []);
  const showNudge = !nudgeGone && bk.ready && bk.state === 'off' && isFsAccessSupported() && !!books && books.length > 0;
  const dismissNudge = () => { try { localStorage.setItem('qb-backup-nudge-dismissed', '1'); } catch { /* ignore */ } setNudgeGone(true); };
  const isDark = document.documentElement.dataset.theme === 'dark';

  const doImport = async (f?: File) => {
    if (!f) return;
    try {
      const id = await importBackup(JSON.parse(await f.text()));
      toast('Imported');
      navigate(`/book/${id}`);
    } catch (e) { toast((e as Error).message || 'Import failed'); }
  };

  const newBtn = <button className="btn primary" onClick={() => setModal({})}><Plus size={15} /> New book</button>;

  return (
    <div className="bs-page">
      <header className="bs-header">
        <div className="bs-wordmark">Quillboard</div>
        <div className="row">
          <button className="icon-btn" title={isDark ? 'Switch to light theme' : 'Switch to dark theme'} aria-label="Toggle theme" onClick={() => save({ theme: isDark ? 'light' : 'dark' })}>
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button className="btn" onClick={() => setBackupsOpen(true)}><HardDrive size={15} /> Backups</button>
          {installed && <button className="btn" onClick={() => setUpdatesOpen(true)}><RefreshCw size={15} /> Updates</button>}
          {updatesOpen && installed && <UpdateModal current={installed} onClose={() => setUpdatesOpen(false)} />}
          <button className="btn" onClick={() => importRef.current?.click()}><Upload size={15} /> Import backup</button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = ''; }} />
          {newBtn}
        </div>
      </header>

      {showNudge && (
        <div className="bk-nudge" role="status">
          <span>Your books only live in this browser. Pick a backup folder to save automatically to disk.</span>
          <button className="btn sm primary" onClick={async () => { try { await chooseBackupFolder(); } catch (e) { toast((e as Error).message); } }}>Choose folder</button>
          <button className="icon-btn" title="Dismiss" aria-label="Dismiss" onClick={dismissNudge}><X size={15} /></button>
        </div>
      )}

      <main className="bs-main">
        {books && books.length === 0 ? (
          <div className="card bs-empty">
            <BookOpen size={40} strokeWidth={1.5} />
            <h2>Your bookshelf is empty</h2>
            <p className="muted">Everything you write is stored locally in this browser — export a backup regularly.</p>
            {newBtn}
          </div>
        ) : (
          <>
            <h1 className="bs-h1">Your books</h1>
            <div className="bs-grid">
              {books?.map((b) => <BookCard key={b.id} book={b} onEdit={() => setModal({ book: b })} onTrash={() => setToTrash(b)} />)}
            </div>
          </>
        )}

        {trashed && trashed.length > 0 && (
          <section className="bs-trash">
            <button className="bs-trash-head" aria-expanded={trashOpen} onClick={() => setTrashOpen((o) => !o)}>
              {trashOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />} Trash ({trashed.length})
            </button>
            {trashOpen && trashed.map((b) => (
              <div key={b.id} className="bs-trash-row card">
                <div style={{ minWidth: 0 }}>
                  <div className="bs-trash-title">{b.title}</div>
                  <div className="muted small">{b.author || 'Unknown author'}</div>
                </div>
                <div className="row">
                  <button className="btn sm" onClick={() => restoreBook(b.id)}>Restore</button>
                  <button className="btn sm danger" onClick={() => setToDelete(b)}>Delete forever</button>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>

      <footer className="bs-footer muted small">Local-first. Your books live in this browser's storage. Use Export backup to keep a copy.</footer>

      {backupsOpen && <BackupModal onClose={() => setBackupsOpen(false)} />}
      {modal && <DetailsModal key={modal.book?.id ?? 'new'} book={modal.book} onClose={() => setModal(null)} />}
      {toTrash && <Confirm title="Move to trash?" message={<>“{toTrash.title}” will move to the trash. You can restore it later.</>} confirmLabel="Move to trash" onCancel={() => setToTrash(null)} onConfirm={async () => { await trashBook(toTrash.id); setToTrash(null); toast('Moved to trash'); }} />}
      {toDelete && <Confirm danger title="Delete forever?" message={<>“{toDelete.title}” and all its chapters and notes will be permanently deleted. This cannot be undone.</>} confirmLabel="Delete forever" onCancel={() => setToDelete(null)} onConfirm={async () => { await deleteBookForever(toDelete.id); setToDelete(null); }} />}
    </div>
  );
}
