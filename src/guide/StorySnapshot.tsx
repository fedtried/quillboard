// "Your story so far": everything she has decided, on one printable page, assembled live from her notes.
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useBookNotes, noteHref } from '../visual/useBookNotes';
import { useGuideShell } from './GuideNav';
import { LESSONS } from './lessons';
import { buildSnapshot, type SnapItem } from './snapshotData';
import { useGuideProgress } from './useLesson';

export default function StorySnapshot() {
  const { bookId = '' } = useParams();
  useGuideShell('snapshot', 'Story so far');
  const notes = useBookNotes(bookId);
  const { rows } = useGuideProgress(bookId);
  const snap = useMemo(() => buildSnapshot(notes, rows), [notes, rows]);
  const base = `/book/${bookId}/guide`;
  const lessonTitle = (id?: string) => LESSONS.find((l) => l.id === id)?.title;

  return (
    <div className="guide-page guide-snapshot">
      <div className="guide-snap-head">
        <h1 className="grow">Your story so far</h1>
        <button className="btn guide-noprint" onClick={() => window.print()}><Printer size={15} /> Print</button>
      </div>
      <p className="guide-summary"><strong>{snap.decided}</strong> thing{snap.decided === 1 ? '' : 's'} decided, <strong>{snap.open}</strong> still open.</p>

      {snap.gaps.length > 0 && (
        <section className="card guide-gaps guide-noprint" aria-label="Good next gaps to fill">
          <strong>Good ones to tackle next</strong>
          <ul>
            {snap.gaps.map((g) => (
              <li key={`${g.lessonId}-${g.label}`}><Link to={`${base}/${g.lessonId}`}>{g.label}</Link><span className="muted small"> in "{lessonTitle(g.lessonId)}"</span></li>
            ))}
          </ul>
        </section>
      )}

      {snap.sections.map((s) => (
        <section key={s.id} className="guide-snap-section">
          <h2>{s.title}</h2>
          {s.emptyHint && <p className="muted">{s.emptyHint}</p>}
          <div className={s.groups.length > 1 ? 'guide-snap-cards' : undefined}>
            {s.groups.map((g) => (
              <div key={g.key} className="guide-snap-group">
                {(g.title || g.image) && (
                  <div className="guide-snap-who">
                    {g.image && <img src={g.image} alt="" />}
                    <strong>{g.title}</strong>
                    {g.note && <Link className="small guide-noprint" to={noteHref(bookId, g.note)}>Open note</Link>}
                  </div>
                )}
                <dl>
                  {g.items.map((it) => <Item key={it.label} it={it} base={base} fallbackHref={g.note ? noteHref(bookId, g.note) : undefined} />)}
                </dl>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Item({ it, base, fallbackHref }: { it: SnapItem; base: string; fallbackHref?: string }) {
  const to = it.lessonId ? `${base}/${it.lessonId}` : fallbackHref;
  return (
    <div className="guide-snap-item">
      <dt>{it.label}</dt>
      <dd>
        {it.value ? <span className="guide-snap-value">{it.value}</span>
          : to ? <Link className="guide-chip" to={to}>Not decided yet</Link>
          : <span className="guide-chip">Not decided yet</span>}
      </dd>
    </div>
  );
}
