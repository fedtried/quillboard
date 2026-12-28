import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { RELATION_STYLES, type RelationKind } from '../../data/visualTypes';

export default function Legend({ kinds }: { kinds: RelationKind[] }) {
  const [open, setOpen] = useState(true);
  if (!kinds.length) return null;
  return (
    <div className="web-card web-legend">
      <button className="web-legend-head" onClick={() => setOpen((o) => !o)} aria-expanded={open} title={open ? 'Collapse legend' : 'Expand legend'}>
        <span>Legend</span>{open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>
      {open && kinds.map((k) => {
        const s = RELATION_STYLES[k];
        return (
          <div key={k} className="web-legend-row">
            <svg width="28" height="8" aria-hidden="true"><line x1="0" y1="4" x2="28" y2="4" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? '5 3' : undefined} /></svg>
            <span>{s.label}</span>
          </div>
        );
      })}
    </div>
  );
}
