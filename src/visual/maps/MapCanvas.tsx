import { memo, useCallback, useEffect, useImperativeHandle, useReducer, useRef, useState, type PointerEvent as RPointerEvent, type Ref } from 'react';
import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import type { MapDoc, MapPin, MapStroke } from '../../data/visualTypes';
import { Confirm, toast } from '../../ui';
import type { NoteRef } from '../useBookNotes';
import { MapBackground } from './backgrounds';
import { pinIcon, MAP_COLORS, PEN_WIDTHS, type MapTool } from './mapIcons';
import MapToolbar from './MapToolbar';
import { PinCard, PinEditor, PinPopover } from './PinEditor';
import { useMapView } from './useMapView';

export interface MapCanvasHandle { focusPin: (id: string) => void }

type Pt = [number, number];
type Gesture =
  | { kind: 'pan'; id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean }
  | { kind: 'pin'; id: number; sx: number; sy: number }
  | { kind: 'draw'; id: number; pts: Pt[]; color: string; width: number }
  | { kind: 'erase'; id: number; changed: boolean };
type PinDrag = { id: number; pinId: string; sx: number; sy: number; ox: number; oy: number; moved: boolean };
type Selected = { id: string; mode: 'card' | 'edit' } | null;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function strokePath(points: Pt[], H: number): string {
  if (!points.length) return '';
  const P = points.map(([x, y]) => [x * 1000, y * H]);
  if (P.length === 1) return `M${P[0][0]} ${P[0][1]}l0.01 0`;
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < P.length - 1; i++) d += `Q${P[i][0]} ${P[i][1]} ${(P[i][0] + P[i + 1][0]) / 2} ${(P[i][1] + P[i + 1][1]) / 2}`;
  d += `L${P[P.length - 1][0]} ${P[P.length - 1][1]}`;
  return d;
}

const StrokePath = memo(function StrokePath({ s, H }: { s: Pick<MapStroke, 'points' | 'color' | 'width'>; H: number }) {
  return <path d={strokePath(s.points, H)} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
});

/** Distance (in map-width units) from point p to the polyline of a stroke; y is scaled by 1/aspect. */
function distToStroke(pts: Pt[], px: number, py: number, k: number): number {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const ax = pts[i][0], ay = pts[i][1] * k;
    const bx = i + 1 < pts.length ? pts[i + 1][0] : ax, by = i + 1 < pts.length ? pts[i + 1][1] * k : ay;
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py * k - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py * k - (ay + t * dy)));
  }
  return best;
}

interface Props { map: MapDoc; bookId: string; notes: NoteRef[]; ref?: Ref<MapCanvasHandle> }

export default function MapCanvas({ map, bookId, notes, ref }: Props) {
  const vpEl = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const aspect = map.aspect > 0 ? map.aspect : 4 / 3;
  const H = 1000 / aspect;
  const { vp, view, viewRef, base, baseRef, setView, fit, zoomBy } = useMapView(vpEl, aspect);

  const [tool, setTool] = useState<MapTool>('select');
  const [color, setColor] = useState(MAP_COLORS[0].value);
  const [penWidth, setPenWidth] = useState(PEN_WIDTHS[1].value);
  const [pins, setPinsState] = useState<MapPin[]>(map.pins);
  const [strokes, setStrokesState] = useState<MapStroke[]>(map.strokes);
  const [selected, setSelected] = useState<Selected>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const pinsRef = useRef(pins); const strokesRef = useRef(strokes);
  const gesture = useRef<Gesture | null>(null);
  const pinDrag = useRef<PinDrag | null>(null);
  const space = useRef(false);
  const lastPin = useRef({ icon: 'MapPin', color: '#9b2226' });

  const setPins = (p: MapPin[]) => { pinsRef.current = p; setPinsState(p); };
  const setStrokes = (s: MapStroke[]) => { strokesRef.current = s; setStrokesState(s); };

  // ---- persistence: debounce while editing, immediate on pointer up; never let the live-query echo clobber local edits.
  const timer = useRef<number | undefined>(undefined);
  const inflight = useRef(0);
  const mapId = map.id;
  const flush = useCallback(() => {
    window.clearTimeout(timer.current); timer.current = undefined;
    inflight.current++;
    db.maps.update(mapId, { pins: pinsRef.current, strokes: strokesRef.current, updatedAt: now() })
      .catch(() => toast('Could not save the map'))
      .finally(() => { inflight.current--; });
  }, [mapId]);
  const commit = useCallback((immediate = false) => {
    if (immediate) { flush(); return; }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 200);
  }, [flush]);
  useEffect(() => () => { if (timer.current !== undefined) flush(); }, [flush]);
  useEffect(() => {
    if (inflight.current > 0 || timer.current !== undefined || gesture.current || pinDrag.current) return;
    if (map.pins !== pinsRef.current) setPins(map.pins);
    if (map.strokes !== strokesRef.current) setStrokes(map.strokes);
  }, [map.pins, map.strokes]);

  const updatePin = (id: string, patch: Partial<MapPin>) => {
    setPins(pinsRef.current.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    if (patch.icon) lastPin.current.icon = patch.icon;
    if (patch.color) lastPin.current.color = patch.color;
    commit();
  };
  const deletePin = (id: string) => { setPins(pinsRef.current.filter((p) => p.id !== id)); setSelected(null); commit(true); };
  const undo = () => { if (!strokesRef.current.length) return; setStrokes(strokesRef.current.slice(0, -1)); commit(true); };

  // ---- keyboard: Space to pan, Escape to close, Ctrl/Cmd+Z to undo a stroke
  useEffect(() => {
    const editable = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (editable(e.target)) return;
      if (e.code === 'Space') { space.current = true; vpEl.current?.classList.add('space'); if (!(e.target instanceof HTMLButtonElement)) e.preventDefault(); }
      else if (e.key === 'Escape') setSelected(null);
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') { space.current = false; vpEl.current?.classList.remove('space'); } };
    const blur = () => { space.current = false; vpEl.current?.classList.remove('space'); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toFrac = (cx: number, cy: number): Pt => {
    const r = mapEl.current?.getBoundingClientRect();
    if (!r || r.width === 0 || r.height === 0) return [0, 0];
    return [(cx - r.left) / r.width, (cy - r.top) / r.height];
  };
  const capture = (el: HTMLElement, id: number) => { try { el.setPointerCapture(id); } catch { /* ignore */ } };
  const release = (el: HTMLElement, id: number) => { try { if (el.hasPointerCapture(id)) el.releasePointerCapture(id); } catch { /* ignore */ } };

  const eraseAt = (g: Extract<Gesture, { kind: 'erase' }>, cx: number, cy: number) => {
    const [fx, fy] = toFrac(cx, cy);
    const r = 10 / (baseRef.current.bw * viewRef.current.z);
    const k = 1 / aspect;
    const keep = strokesRef.current.filter((s) => distToStroke(s.points, fx, fy, k) > r + s.width / 2000);
    if (keep.length !== strokesRef.current.length) { setStrokes(keep); g.changed = true; }
  };

  // ---- viewport pointer handling (pan / pin drop / pen / eraser)
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (gesture.current || (e.button !== 0 && e.button !== 1)) return;
    if (e.button === 1) e.preventDefault();
    const el = e.currentTarget;
    const id = e.pointerId;
    if (e.button === 1 || space.current || tool === 'select') {
      capture(el, id);
      gesture.current = { kind: 'pan', id, sx: e.clientX, sy: e.clientY, ox: viewRef.current.x, oy: viewRef.current.y, moved: false };
    } else if (tool === 'pin') {
      capture(el, id);
      gesture.current = { kind: 'pin', id, sx: e.clientX, sy: e.clientY };
    } else if (tool === 'pen') {
      capture(el, id);
      gesture.current = { kind: 'draw', id, pts: [toFrac(e.clientX, e.clientY).map(clamp01) as Pt], color, width: penWidth };
      bump();
    } else {
      capture(el, id);
      const g: Gesture = { kind: 'erase', id, changed: false };
      gesture.current = g;
      eraseAt(g, e.clientX, e.clientY);
    }
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'pan') {
      const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
      if (!g.moved && Math.hypot(dx, dy) < 3) return;
      g.moved = true;
      setView({ z: viewRef.current.z, x: g.ox + dx, y: g.oy + dy });
    } else if (g.kind === 'draw') {
      const [fx, fy] = toFrac(e.clientX, e.clientY).map(clamp01);
      const last = g.pts[g.pts.length - 1];
      if (Math.hypot(fx - last[0], (fy - last[1]) / aspect) < Math.max(0.0004, 0.002 / viewRef.current.z)) return;
      g.pts.push([fx, fy]);
      bump();
    } else if (g.kind === 'erase') eraseAt(g, e.clientX, e.clientY);
  };
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    release(e.currentTarget, e.pointerId);
    const cancelled = e.type === 'pointercancel';
    if (g.kind === 'pan') { if (!g.moved && !cancelled) setSelected(null); }
    else if (g.kind === 'pin') {
      if (cancelled || Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 5) return;
      const [fx, fy] = toFrac(e.clientX, e.clientY);
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
      const pin: MapPin = { id: newId(), label: '', noteId: null, x: fx, y: fy, icon: lastPin.current.icon, color: lastPin.current.color };
      setPins([...pinsRef.current, pin]);
      setSelected({ id: pin.id, mode: 'edit' });
      commit(true);
    } else if (g.kind === 'draw') {
      if (cancelled) { bump(); return; }
      const points = g.pts.length === 1 ? [g.pts[0], g.pts[0]] : g.pts;
      setStrokes([...strokesRef.current, { id: newId(), color: g.color, width: g.width, points }]);
      commit(true);
    } else if (g.changed) commit(true);
  };

  // ---- pin dragging (Select tool) and click-to-open
  const pinDown = (e: RPointerEvent<HTMLDivElement>, p: MapPin) => {
    if (tool === 'pen' || tool === 'eraser' || space.current || e.button !== 0 || pinDrag.current) return;
    e.stopPropagation();
    capture(e.currentTarget, e.pointerId);
    pinDrag.current = { id: e.pointerId, pinId: p.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
  };
  const pinMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = pinDrag.current;
    if (!d || d.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    const { bw, bh } = baseRef.current; const z = viewRef.current.z;
    setPins(pinsRef.current.map((p) => (p.id === d.pinId ? { ...p, x: clamp01(d.ox + dx / (bw * z)), y: clamp01(d.oy + dy / (bh * z)) } : p)));
  };
  const pinUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = pinDrag.current;
    if (!d || d.id !== e.pointerId) return;
    e.stopPropagation();
    pinDrag.current = null;
    release(e.currentTarget, e.pointerId);
    if (e.type === 'pointercancel') return;
    if (d.moved) commit(true);
    else setSelected({ id: d.pinId, mode: 'card' });
  };

  useImperativeHandle(ref, () => ({
    focusPin: (id: string) => {
      const p = pinsRef.current.find((q) => q.id === id);
      if (!p) return;
      const z = Math.max(viewRef.current.z, 1.5);
      const { bw, bh } = baseRef.current;
      setView({ z, x: vp.w / 2 - p.x * bw * z, y: vp.h / 2 - p.y * bh * z });
      setSelected({ id, mode: 'card' });
    },
  }), [setView, vp.w, vp.h]);

  const sel = selected ? pins.find((p) => p.id === selected.id) : undefined;
  let pop: { left: number; top: number } | null = null;
  if (sel) {
    const sx = view.x + sel.x * base.bw * view.z, sy = view.y + sel.y * base.bh * view.z;
    const h = selected?.mode === 'edit' ? 470 : 220;
    const left = Math.max(8, Math.min(vp.w - 308, sx - 150));
    const below = sy + 30;
    pop = { left, top: below + h > vp.h - 8 ? Math.max(8, sy - 26 - h) : below };
  }
  const draft = gesture.current?.kind === 'draw' ? gesture.current : null;
  const cursor = tool === 'select' ? 'tool-select' : `tool-${tool}`;

  return (
    <div className="map-wrap">
      <div ref={vpEl} className={`map-viewport ${cursor}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()}>
        {vp.w > 0 && (
          <div ref={mapEl} className="map-sheet" style={{ width: base.bw, height: base.bh, transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
            <MapBackground map={map} />
            <svg className="map-strokes" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden="true">
              {strokes.map((s) => <StrokePath key={s.id} s={s} H={H} />)}
              {draft && <StrokePath s={{ points: draft.pts, color: draft.color, width: draft.width }} H={H} />}
            </svg>
            {pins.map((p) => {
              const Icon = pinIcon(p.icon);
              return (
                <div key={p.id} className={`map-pin${selected?.id === p.id ? ' sel' : ''}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: `scale(${1 / view.z})` }}
                  onPointerDown={(e) => pinDown(e, p)} onPointerMove={pinMove} onPointerUp={pinUp} onPointerCancel={pinUp} title={p.label || 'Place'}>
                  <span className="map-pin-badge" style={{ background: p.color }}><Icon size={15} /></span>
                  {p.label && <span className="map-pin-label">{p.label}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <MapToolbar tool={tool} onTool={setTool} color={color} onColor={setColor} width={penWidth} onWidth={setPenWidth}
        canUndo={strokes.length > 0} onUndo={undo} onClear={() => setConfirmClear(true)} onFit={fit} onZoom={zoomBy} zoom={view.z} />
      {sel && pop && selected && (
        <PinPopover left={pop.left} top={pop.top} label={selected.mode === 'edit' ? 'Edit place' : 'Place details'}>
          {selected.mode === 'edit'
            ? <PinEditor key={sel.id} pin={sel} notes={notes} onChange={(patch) => updatePin(sel.id, patch)} onDone={() => { commit(true); setSelected({ id: sel.id, mode: 'card' }); }} onDelete={() => deletePin(sel.id)} />
            : <PinCard pin={sel} bookId={bookId} notes={notes} onEdit={() => setSelected({ id: sel.id, mode: 'edit' })} onDelete={() => deletePin(sel.id)} onClose={() => setSelected(null)} />}
        </PinPopover>
      )}
      {confirmClear && <Confirm title="Clear all strokes?" message="This removes every pen drawing on this map. Pins stay." confirmLabel="Clear strokes" danger onCancel={() => setConfirmClear(false)} onConfirm={() => { setConfirmClear(false); setStrokes([]); commit(true); }} />}
    </div>
  );
}
