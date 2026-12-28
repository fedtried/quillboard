import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Outlet, useParams, useLocation, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Library, BookOpen, StickyNote, Shapes, Sun, Moon, Trash2, Search, PanelLeft, Compass } from 'lucide-react';
import { db } from '../data/db';
import { BookContext } from './BookContext';
import { useSettings } from './useSettings';
import SearchModal from './SearchModal';
import BackupIndicator from './BackupIndicator';
import { initBackup, startBackupWatcher } from '../data/backup';

export default function BookLayout() {
  const { bookId = '' } = useParams();
  const book = useLiveQuery(() => db.books.get(bookId).then((b) => b ?? null), [bookId]);
  const [settings, save] = useSettings();
  const loc = useLocation();
  const [sidebar, setSidebar] = useState<ReactNode>(null);
  const [rightRail, setRightRail] = useState<ReactNode>(null);
  const [panel, setPanel] = useState<ReactNode>(null);
  const [topbar, setTopbar] = useState<ReactNode>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleSidebar = useCallback(() => setSidebarOpen((o) => !o), []);
  useEffect(() => { void initBackup(); startBackupWatcher(); }, []);

  const inManuscript = loc.pathname.includes('/chapter/');
  const inPlanning = loc.pathname.includes('/board/') || loc.pathname.endsWith('/planning');
  const inVisual = loc.pathname.includes('/visual');
  const inTrash = loc.pathname.endsWith('/trash');
  const inExport = loc.pathname.endsWith('/export');

  const ctx = useMemo(() => book ? ({ book, setSidebar, setRightRail, setPanel, setTopbar, sidebarOpen, toggleSidebar }) : null, [book, sidebarOpen, toggleSidebar]);

  if (book === undefined) return null;
  if (book === null || !ctx) return <div className="empty"><div><h2>Book not found</h2><Link className="btn" to="/">Back to bookshelf</Link></div></div>;

  const resolvedDark = document.documentElement.dataset.theme === 'dark';
  const initials = (book.author || 'Q').split(/\s+/).map((s) => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <BookContext.Provider value={ctx}>
      <div className={`shell${sidebarOpen ? '' : ' no-sidebar'}`}>
        <nav className="rail" aria-label="Main">
          <button className="rail-btn" onClick={toggleSidebar} data-tip="Toggle sidebar"><PanelLeft size={18} /></button>
          <Link className="rail-btn" to="/" data-tip="Bookshelf"><Library size={18} /></Link>
          <Link className={`rail-btn${loc.pathname.includes('/guide') ? ' active' : ''}`} to={`/book/${bookId}/guide`} data-tip="Guide: what to do next"><Compass size={18} /></Link>
          <Link className={`rail-btn${inManuscript ? ' active' : ''}`} to={`/book/${bookId}`} data-tip="Manuscript"><BookOpen size={18} /></Link>
          <Link className={`rail-btn${inPlanning ? ' active' : ''}`} to={`/book/${bookId}/planning`} data-tip="Planning boards"><StickyNote size={18} /></Link>
          <Link className={`rail-btn${inVisual ? ' active' : ''}`} to={`/book/${bookId}/visual`} data-tip="Visuals: web, story board, maps, mood boards"><Shapes size={18} /></Link>
          <div className="spacer" />
          <button className="rail-btn" data-tip="Switch theme" onClick={() => save({ theme: resolvedDark ? 'light' : 'dark' })}>{resolvedDark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <Link className={`rail-btn${inTrash ? ' active' : ''}`} to={`/book/${bookId}/trash`} data-tip="Trash"><Trash2 size={18} /></Link>
          <button className="rail-btn" data-tip="Search (⌘K)" onClick={() => setSearchOpen(true)}><Search size={18} /></button>
          <BackupIndicator />
          <div className="avatar" data-tip={book.author || 'Author'}>{initials}</div>
        </nav>
        <aside className="sidebar">{sidebarOpen && sidebar}</aside>
        <main className="main">
          {topbar}
          <div className="content">
            <Outlet />
          </div>
        </main>
        {(panel || rightRail) && (
          <div style={{ display: 'flex' }}>
            {panel}
            {rightRail}
          </div>
        )}
      </div>
      {searchOpen && <SearchModal bookId={bookId} onClose={() => setSearchOpen(false)} />}
      <Hotkeys onSearch={() => setSearchOpen(true)} />
      {inExport && null}
      {settings.focusMode && null}
    </BookContext.Provider>
  );
}

function Hotkeys({ onSearch }: { onSearch: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onSearch(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSearch]);
  return null;
}
