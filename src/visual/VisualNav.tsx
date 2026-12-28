import { Link, useParams } from 'react-router-dom';
import { Network, KanbanSquare, Map as MapIcon, Images, LayoutGrid } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useBook } from '../shell/BookContext';

export type VisualArea = 'home' | 'web' | 'story' | 'maps' | 'moods';

const AREAS: { key: VisualArea; label: string; path: string; icon: typeof Network; blurb: string }[] = [
  { key: 'web', label: 'Relationship web', path: 'web', icon: Network, blurb: 'Who loves, owes, fears and betrays whom' },
  { key: 'story', label: 'Story board', path: 'story', icon: KanbanSquare, blurb: 'The plot as cards you can move around' },
  { key: 'maps', label: 'Maps', path: 'maps', icon: MapIcon, blurb: 'Sketch places and pin them to your notes' },
  { key: 'moods', label: 'Mood boards', path: 'moods', icon: Images, blurb: 'Pictures, colours and feelings' },
];
export { AREAS };

/** Sidebar navigation shared by every visual tool. Put your own list below it via `extra`. */
export function VisualNav({ active, extra }: { active: VisualArea; extra?: ReactNode }) {
  const { bookId = '' } = useParams();
  return (
    <div>
      <div className="sidebar-head">Visuals</div>
      <div className="board-switch">
        <Link to={`/book/${bookId}/visual`} className={`board-chip${active === 'home' ? ' active' : ''}`}><LayoutGrid size={15} /><span className="label">Overview</span></Link>
        {AREAS.map((a) => {
          const Icon = a.icon;
          return (
            <Link key={a.key} to={`/book/${bookId}/visual/${a.path}`} className={`board-chip${active === a.key ? ' active' : ''}`} aria-current={active === a.key ? 'page' : undefined}>
              <Icon size={15} /><span className="label">{a.label}</span>
            </Link>
          );
        })}
      </div>
      {extra}
    </div>
  );
}

/** Sets the shell's sidebar/topbar/panels for a visual tool in one call. Call it at the top of each tool's view. */
export function useVisualShell(active: VisualArea, opts: { title: string; extraSidebar?: ReactNode; topbarRight?: ReactNode }) {
  const { book, setSidebar, setTopbar, setRightRail, setPanel } = useBook();
  const { extraSidebar, topbarRight, title } = opts;
  useEffect(() => {
    setRightRail(null);
    setPanel(null);
    setSidebar(<VisualNav active={active} extra={extraSidebar} />);
    setTopbar(
      <div className="topbar">
        <div className="crumbs"><Link to={`/book/${book.id}/visual`}>Visuals</Link><span>›</span><span className="cur">{title}</span></div>
        <div className="grow" />
        {topbarRight}
      </div>,
    );
  }, [active, title, extraSidebar, topbarRight, book.id, setSidebar, setTopbar, setRightRail, setPanel]);
  return book;
}
