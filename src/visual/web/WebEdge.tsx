import { BaseEdge, EdgeLabelRenderer, useInternalNode, type Edge, type EdgeProps } from '@xyflow/react';
import { RELATION_STYLES, type RelationKind } from '../../data/visualTypes';
import { NODE_R, NODE_W } from './layout';

export type RelationData = {
  kind: RelationKind;
  label: string;
  /** Sideways bend in px, so several relations between the same pair stay apart. */
  offset: number;
  onSelect: (id: string) => void;
};
export type RelationEdge = Edge<RelationData, 'relation'>;

function useCentre(id: string) {
  const n = useInternalNode(id);
  if (!n) return null;
  const p = n.internals.positionAbsolute;
  return { x: p.x + NODE_W / 2, y: p.y + NODE_R };
}

export default function WebEdge({ id, source, target, data, selected, markerEnd }: EdgeProps<RelationEdge>) {
  const a = useCentre(source);
  const b = useCentre(target);
  if (!a || !b || !data) return null;
  const style = RELATION_STYLES[data.kind] ?? RELATION_STYLES.other;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < NODE_R * 2 + 4) return null;
  const ctrl = { x: (a.x + b.x) / 2 + (-dy / len) * data.offset * 2, y: (a.y + b.y) / 2 + (dx / len) * data.offset * 2 };
  const clip = (from: { x: number; y: number }, toward: { x: number; y: number }) => {
    const l = Math.hypot(toward.x - from.x, toward.y - from.y) || 1;
    const gap = NODE_R + 3;
    return { x: from.x + ((toward.x - from.x) / l) * gap, y: from.y + ((toward.y - from.y) / l) * gap };
  };
  const s = clip(a, ctrl);
  const t = clip(b, ctrl);
  const path = `M ${s.x} ${s.y} Q ${ctrl.x} ${ctrl.y} ${t.x} ${t.y}`;
  const lx = 0.25 * s.x + 0.5 * ctrl.x + 0.25 * t.x;
  const ly = 0.25 * s.y + 0.5 * ctrl.y + 0.25 * t.y;
  const text = data.label.trim() || style.label;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={22}
        style={{ stroke: style.color, strokeWidth: selected ? 3.5 : 2, strokeDasharray: style.dashed ? '7 5' : undefined }}
      />
      <EdgeLabelRenderer>
        <button
          type="button"
          className={`web-edge-label nodrag nopan${selected ? ' selected' : ''}`}
          style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`, borderColor: style.color }}
          onClick={(e) => { e.stopPropagation(); data.onSelect(id); }}
          title="Edit this relationship"
        >
          <span className="dot" style={{ background: style.color }} />
          {text}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}
