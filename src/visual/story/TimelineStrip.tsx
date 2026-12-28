import type { StoryColumn } from '../../data/visualTypes';

/** Pacing bar: one segment per lane, width proportional to its card count. */
export default function TimelineStrip({ columns, counts, onPick }: { columns: StoryColumn[]; counts: Record<string, number>; onPick: (id: string) => void }) {
  if (!columns.length) return null;
  const total = columns.reduce((n, c) => n + (counts[c.id] ?? 0), 0);
  return (
    <div className="st-timeline" role="list" aria-label="Pacing: cards per lane">
      {columns.map((c) => {
        const n = counts[c.id] ?? 0;
        return (
          <button key={c.id} role="listitem" className="st-seg" style={{ flex: `${Math.max(n, 0.6)} 1 0`, background: c.color }} onClick={() => onPick(c.id)}
            title={`${c.name}: ${n} card${n === 1 ? '' : 's'}${total ? ` (${Math.round((n / total) * 100)}%)` : ''}`}>
            <span>{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
