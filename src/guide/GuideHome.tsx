// The calm dashboard: one clear next step, progress, and the whole path.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ChevronRight, ListChecks } from 'lucide-react';
import { useBookNotes } from '../visual/useBookNotes';
import { answerCounts } from './binding';
import { useGuideShell } from './GuideNav';
import { STAGES } from './lessons';
import { ORDERED_LESSONS, useGuideProgress } from './useLesson';
import { buildSnapshot } from './snapshotData';

const storeKey = (bookId: string) => `guide.open.${bookId}`;
function loadOpen(bookId: string): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(storeKey(bookId)) ?? '{}') as Record<string, boolean>; } catch { return {}; }
}

export default function GuideHome() {
  const { bookId = '' } = useParams();
  const { stats, byLesson } = useGuideShell('home');
  const { rows } = useGuideProgress(bookId);
  const notes = useBookNotes(bookId);
  const [open, setOpen] = useState<Record<string, boolean>>(() => loadOpen(bookId));
  const base = `/book/${bookId}/guide`;
  const snapshot = useMemo(() => buildSnapshot(notes, rows), [notes, rows]);

  if (ORDERED_LESSONS.length === 0) {
    return (
      <div className="guide-page">
        <h1>Guide</h1>
        <div className="card guide-hero"><h2>The lessons are being prepared</h2><p className="muted">Check back soon. Your planning notes work as usual in the meantime.</p></div>
      </div>
    );
  }

  const next = stats.next;
  const nextStageIdx = next ? STAGES.findIndex((s) => s.id === next.stage) : STAGES.length;
  const isOpen = (stageId: string, i: number) => open[stageId] ?? i <= nextStageIdx;
  const toggle = (stageId: string, i: number) => {
    const v = !isOpen(stageId, i);
    const nextState = { ...open, [stageId]: v };
    setOpen(nextState);
    try { localStorage.setItem(storeKey(bookId), JSON.stringify(nextState)); } catch { /* storage unavailable: fine */ }
  };
  const started = next ? (byLesson.get(next.id)?.updatedAt ?? 0) > 0 : false;
  const pct = Math.round((stats.done / stats.total) * 100);

  return (
    <div className="guide-page">
      <h1>Guide</h1>

      {next ? (
        <section className="card guide-hero" aria-label="Your next step">
          <div className="guide-eyebrow">Your next step</div>
          <h2>{next.title}</h2>
          <p>{next.summary}</p>
          <div className="guide-hero-row">
            <Link className="btn primary" to={`${base}/${next.id}`}>{started ? 'Continue' : 'Start'} <ArrowRight size={15} /></Link>
            <span className="muted">About {next.minutes} min</span>
          </div>
        </section>
      ) : (
        <section className="card guide-hero" aria-label="All steps done">
          <div className="guide-eyebrow">All done</div>
          <h2>You've been through every step</h2>
          <p>Your plan is gathered in one place. Read it through, and change anything that no longer feels right.</p>
          <Link className="btn primary" to={`${base}/snapshot`}>See your story so far <ArrowRight size={15} /></Link>
        </section>
      )}

      <div className="guide-progress" role="group" aria-label="Progress">
        <div>{stats.done} of {stats.total} steps done</div>
        <div className="guide-bar" role="progressbar" aria-valuemin={0} aria-valuemax={stats.total} aria-valuenow={stats.done}><span style={{ width: `${pct}%` }} /></div>
      </div>

      <h2 className="guide-h2">The path</h2>
      {STAGES.map((stage, si) => {
        const lessons = ORDERED_LESSONS.filter((l) => l.stage === stage.id);
        if (!lessons.length) return null;
        const c = stats.byStage[stage.id];
        const expanded = isOpen(stage.id, si);
        return (
          <section key={stage.id} className="guide-stage">
            <button className="guide-stage-head" onClick={() => toggle(stage.id, si)} aria-expanded={expanded}>
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <span className="guide-stage-title">{stage.title}</span>
              <span className="muted small">{c.done}/{c.total}</span>
            </button>
            {expanded && <p className="muted guide-stage-blurb">{stage.blurb}</p>}
            {expanded && (
              <ol className="guide-rows">
                {lessons.map((l) => {
                  const p = byLesson.get(l.id);
                  const isNext = next?.id === l.id;
                  const { filled, total } = answerCounts(l, p, notes, rows);
                  return (
                    <li key={l.id}>
                      <Link to={`${base}/${l.id}`} className={`guide-row${isNext ? ' next' : ''}${p?.done ? ' done' : ''}`} aria-current={isNext ? 'step' : undefined}>
                        <span className="guide-status" aria-label={p?.done ? 'Done' : isNext ? 'Next' : 'Not started'}>{p?.done && <Check size={13} />}</span>
                        <span className="guide-row-title">{l.title}</span>
                        {total > 0 && <span className="muted small">{filled}/{total} filled</span>}
                        <span className="muted small">{l.minutes} min</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}

      <Link className="card guide-snap-card" to={`${base}/snapshot`}>
        <ListChecks size={20} />
        <span className="grow"><strong>See your story so far</strong><br /><span className="muted small">{snapshot.open === 0 ? 'Nothing left open.' : `${snapshot.open} thing${snapshot.open === 1 ? '' : 's'} still open`}, {snapshot.decided} decided</span></span>
        <ArrowRight size={16} />
      </Link>

      <div className="guide-how">
        <strong>How this works</strong>
        <ul>
          <li>Do one step at a time. Rough answers are fine.</li>
          <li>Your answers save straight into your planning notes.</li>
          <li>Stop whenever you like. We'll remember where you were.</li>
        </ul>
      </div>
    </div>
  );
}
