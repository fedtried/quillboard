import { ArrowLeftRight, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Relation, RelationKind } from '../../data/visualTypes';
import { RELATION_STYLES } from '../../data/visualTypes';

interface Props {
  relation: Relation;
  fromName: string;
  toName: string;
  onChange: (patch: Partial<Pick<Relation, 'kind' | 'label'>>) => void;
  onSwap: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Floating card to edit the selected relationship. Mount with key={relation.id}. */
export default function EdgeEditor({ relation, fromName, toName, onChange, onSwap, onDelete, onClose }: Props) {
  const [label, setLabel] = useState(relation.label);
  return (
    <div className="web-card web-editor" role="dialog" aria-label="Edit relationship">
      <div className="web-card-head">
        <span className="web-pair"><b>{fromName}</b> → <b>{toName}</b></span>
        <button className="icon-btn" onClick={onClose} title="Close" aria-label="Close editor"><X size={16} /></button>
      </div>
      <div className="web-chips">
        {(Object.keys(RELATION_STYLES) as RelationKind[]).map((k) => {
          const s = RELATION_STYLES[k];
          const active = relation.kind === k;
          return (
            <button
              key={k}
              className={`web-chip${active ? ' active' : ''}`}
              style={active ? { background: s.color, borderColor: s.color, color: '#fff' } : { borderColor: s.color }}
              onClick={() => onChange({ kind: k })}
              title={s.label}
              aria-pressed={active}
            >
              {s.label}
            </button>
          );
        })}
      </div>
      <input
        className="input"
        placeholder="e.g. owes a life debt"
        value={label}
        onChange={(e) => { setLabel(e.target.value); onChange({ label: e.target.value }); }}
        aria-label="Relationship label"
      />
      <div className="web-card-actions">
        <button className="btn sm" onClick={onSwap} title="Swap direction"><ArrowLeftRight size={14} /> Swap direction</button>
        <button className="btn sm danger" onClick={onDelete} title="Delete relationship"><Trash2 size={14} /> Delete</button>
      </div>
    </div>
  );
}
