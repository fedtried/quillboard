import { memo, useRef, type PointerEvent as RPE } from 'react';
import { Link } from 'react-router-dom';
import { Link2 } from 'lucide-react';
import DraftText from './DraftText';

export interface Rect { id: string; x: number; y: number; w: number; h: number }
export type Patch = Partial<{ x: number; y: number; w: number; h: number; z: number; text: string }>;

interface Props {
  id: string; kind: 'image' | 'text' | 'color';
  src?: string; caption: string; text?: string; color?: string;
  z: number; x: number; y: number; w: number; h: number;
  selected: boolean; editing: boolean;
  noteLabel: string | null; noteHref: string;
  onSelect: (id: string) => void;
  onFront: (id: string) => void;
  onLive: (r: Rect) => void;
  onCommit: (id: string, patch: Patch | null) => void;
  onStartEdit: (id: string) => void;
  onStopEdit: () => void;
}

interface Gesture { sx: number; sy: number; ox: number; oy: number; ow: number; oh: number; moved: boolean; last: Rect }

function MoodItemView(p: Props) {
  const { id, kind, x, y, w, h } = p;
  const g = useRef<Gesture | null>(null);

  const start = (e: RPE<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    g.current = { sx: e.clientX, sy: e.clientY, ox: x, oy: y, ow: w, oh: h, moved: false, last: { id, x, y, w, h } };
  };
  const finish = (e: RPE<HTMLElement>, resize: boolean) => {
    const s = g.current; g.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (!s) return;
    if (!s.moved) { p.onCommit(id, null); return; }
    const { x: nx, y: ny, w: nw, h: nh } = s.last;
    p.onCommit(id, resize ? { w: nw, h: nh } : { x: nx, y: ny });
  };

  const onDown = (e: RPE<HTMLDivElement>) => {
    if (e.button !== 0 || p.editing) return;
    if ((e.target as HTMLElement).closest('[data-nodrag]')) return;
    e.stopPropagation();
    p.onSelect(id); p.onFront(id);
    start(e);
  };
  const onMove = (e: RPE<HTMLDivElement>) => {
    const s = g.current; if (!s) return;
    const dx = e.clientX - s.sx, dy = e.clientY - s.sy;
    if (!s.moved && Math.hypot(dx, dy) < 3) return;
    s.moved = true;
    s.last = { id, x: Math.max(0, Math.round(s.ox + dx)), y: Math.max(0, Math.round(s.oy + dy)), w: s.ow, h: s.oh };
    p.onLive(s.last);
  };

  const onRDown = (e: RPE<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation(); e.preventDefault();
    p.onSelect(id);
    start(e);
  };
  const onRMove = (e: RPE<HTMLDivElement>) => {
    const s = g.current; if (!s) return;
    const dx = e.clientX - s.sx, dy = e.clientY - s.sy;
    s.moved = true;
    const nw = Math.max(60, Math.round(s.ow + dx));
    const nh = kind === 'image' ? Math.max(30, Math.round((nw * s.oh) / s.ow)) : Math.max(60, Math.round(s.oh + dy));
    s.last = { id, x: s.ox, y: s.oy, w: nw, h: nh };
    p.onLive(s.last);
  };

  const hasFoot = !!p.caption || p.noteLabel !== null;
  return (
    <div
      className={`mi mi-${kind}${p.selected ? ' selected' : ''}`}
      style={{ left: x, top: y, width: w, height: h, zIndex: p.z }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={(e) => finish(e, false)} onPointerCancel={(e) => finish(e, false)}
      onDoubleClick={() => kind === 'text' && p.onStartEdit(id)}
    >
      {kind === 'image' && <img src={p.src} alt={p.caption || 'Mood board image'} draggable={false} />}
      {kind === 'text' && (
        <div className="mi-note" style={{ background: p.color || '#fff3b0' }}>
          {p.editing
            ? <DraftText multiline autoFocus value={p.text ?? ''} onCommit={(v) => p.onCommit(id, { text: v })} onDone={p.onStopEdit} placeholder="Write something…" ariaLabel="Note text" />
            : p.text ? <div className="mi-note-text">{p.text}</div> : <div className="mi-note-text faint">Double-click to write…</div>}
        </div>
      )}
      {kind === 'color' && (
        <div className="mi-swatch">
          <div className="mi-swatch-fill" style={{ background: p.color }} />
          <div className="mi-swatch-hex">{(p.color || '').toUpperCase()}</div>
        </div>
      )}
      {hasFoot && (
        <div className="mi-foot">
          {p.caption && <span className="mi-cap">{p.caption}</span>}
          {p.noteLabel !== null && (
            <Link data-nodrag className={`mi-chip${p.noteLabel === 'missing' ? ' missing' : ''}`} to={p.noteHref || '#'} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { if (!p.noteHref) e.preventDefault(); }} title="Open linked note">
              <Link2 size={11} />{p.noteLabel}
            </Link>
          )}
        </div>
      )}
      {p.selected && <div className="mi-handle" title="Resize" aria-label="Resize" onPointerDown={onRDown} onPointerMove={onRMove} onPointerUp={(e) => finish(e, true)} onPointerCancel={(e) => finish(e, true)} />}
    </div>
  );
}
export default memo(MoodItemView);
