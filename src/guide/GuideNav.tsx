// Sidebar + topbar for every guide page. Called at the top of each page.
import { useEffect, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Compass, ListChecks, Sparkles } from 'lucide-react';
import { useBook } from '../shell/BookContext';
import { STAGES } from './lessons';
import { ORDERED_LESSONS, useGuideProgress } from './useLesson';
import type { GuideLesson, GuideProgress } from './types';
import './guide.css';

export interface GuideStats {
  done: number;
  total: number;
  next: GuideLesson | undefined;
  byStage: Record<string, { done: number; total: number }>;
}

export function computeStats(byLesson: Map<string, GuideProgress>): GuideStats {
  const byStage: GuideStats['byStage'] = {};
  let done = 0;
  for (const l of ORDERED_LESSONS) {
    const s = (byStage[l.stage] ??= { done: 0, total: 0 });
    s.total++;
    if (byLesson.get(l.id)?.done) { s.done++; done++; }
  }
  return { done, total: ORDERED_LESSONS.length, next: ORDERED_LESSONS.find((l) => !byLesson.get(l.id)?.done), byStage };
}

export type GuideArea = 'home' | 'snapshot' | 'lesson';

export function useGuideShell(area: GuideArea, crumb?: ReactNode) {
  const { book, setSidebar, setTopbar, setRightRail, setPanel } = useBook();
  const { byLesson } = useGuideProgress(book.id);
  const stats = useMemo(() => computeStats(byLesson), [byLesson]);
  const nextId = stats.next?.id;

  useEffect(() => {
    setRightRail(null);
    setPanel(null);
    const base = `/book/${book.id}/guide`;
    setSidebar(
      <div>
        <div className="sidebar-head">Guide</div>
        <div className="board-switch">
          <Link to={nextId ? `${base}/${nextId}` : base} className="board-chip"><Sparkles size={15} /><span className="label">Next step</span></Link>
          <Link to={base} className={`board-chip${area === 'home' ? ' active' : ''}`}><Compass size={15} /><span className="label">Overview</span></Link>
          <Link to={`${base}/snapshot`} className={`board-chip${area === 'snapshot' ? ' active' : ''}`}><ListChecks size={15} /><span className="label">Story so far</span></Link>
        </div>
        <div className="section-head">Stages</div>
        <div className="board-switch" style={{ borderBottom: 0 }}>
          {STAGES.map((s) => {
            const c = stats.byStage[s.id] ?? { done: 0, total: 0 };
            if (!c.total) return null;
            const inStage = ORDERED_LESSONS.filter((l) => l.stage === s.id);
            const first = inStage.find((l) => !byLesson.get(l.id)?.done) ?? inStage[0];
            return (
              <Link key={s.id} to={first ? `${base}/${first.id}` : base} className="board-chip">
                {c.done === c.total ? <Check size={15} /> : <span className="guide-dot" aria-hidden />}
                <span className="label">{s.title}</span>
                <span className="small" style={{ opacity: 0.7 }}>{c.done}/{c.total}</span>
              </Link>
            );
          })}
        </div>
      </div>,
    );
    setTopbar(
      <div className="topbar">
        <div className="crumbs">
          {crumb ? <><Link to={base}>Guide</Link><span>›</span><span className="cur">{crumb}</span></> : <span className="cur">Guide</span>}
        </div>
        <div className="grow" />
      </div>,
    );
  }, [area, crumb, book.id, nextId, stats, byLesson, setSidebar, setTopbar, setRightRail, setPanel]);

  return { book, byLesson, stats };
}
