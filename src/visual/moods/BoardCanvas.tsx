import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import type { MoodItem } from '../../data/visualTypes';
import { noteHref, type NoteRef } from '../useBookNotes';
import MoodItemView, { type Patch, type Rect } from './MoodItemView';
import ItemBar from './ItemBar';
import { isTyping, modalOpen, type Origin } from './actions';

interface Props {
  bookId: string;
  items: MoodItem[];
  notes: NoteRef[];
  selectedId: string | null;
  editingId: string | null;
  onSelect: (id: string | null) => void;
  onEditing: (id: string | null) => void;
  onPatch: (id: string, patch: Partial<MoodItem>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDropFiles: (files: File[], at: Origin) => void;
}

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');

export default function BoardCanvas(props: Props) {
  const { items, notes, selectedId, editingId } = props;
  const P = useRef(props); P.current = props;
  const canvas = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Rect | null>(null);
  const [over, setOver] = useState(false);
  const dragging = useRef(false);

  // Drop the local drag override once the saved items have caught up.
  useEffect(() => { if (!dragging.current) setLive(null); }, [items]);

  const onLive = useCallback((r: Rect) => { dragging.current = true; setLive(r); }, []);
  const onCommit = useCallback((id: string, patch: Patch | null) => {
    dragging.current = false;
    if (!patch) { setLive(null); return; }
    P.current.onPatch(id, patch);
  }, []);
  const onSelect = useCallback((id: string) => P.current.onSelect(id), []);
  const onStartEdit = useCallback((id: string) => { P.current.onSelect(id); P.current.onEditing(id); }, []);
  const onStopEdit = useCallback(() => P.current.onEditing(null), []);
  const onFront = useCallback((id: string) => {
    const its = P.current.items;
    const top = its.reduce((m, i) => (i.id === id ? m : Math.max(m, i.z)), 0);
    const me = its.find((i) => i.id === id);
    if (me && me.z <= top) P.current.onPatch(id, { z: top + 1 });
  }, []);

  // Keyboard: delete, escape, nudge.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || modalOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
      const { selectedId: sid, items: its } = P.current;
      if (!sid) return;
      const it = its.find((i) => i.id === sid);
      if (!it) return;
      const step = e.shiftKey ? 10 : 1;
      const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); P.current.onDelete(sid); }
      else if (e.key === 'Escape') P.current.onSelect(null);
      else if (d[e.key]) { e.preventDefault(); P.current.onPatch(sid, { x: Math.max(0, it.x + d[e.key][0]), y: Math.max(0, it.y + d[e.key][1]) }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const noteMap = useMemo(() => new Map(notes.map((n) => [n.note.id, n])), [notes]);
  const size = useMemo(() => ({
    w: Math.max(3000, ...items.map((i) => i.x + i.w + 400)),
    h: Math.max(2000, ...items.map((i) => i.y + i.h + 400)),
  }), [items]);

  const drop = (e: DragEvent) => {
    setOver(false);
    const files = Array.from(e.dataTransfer?.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    const r = canvas.current?.getBoundingClientRect();
    P.current.onDropFiles(files, { x: Math.max(0, Math.round(e.clientX - (r?.left ?? 0))), y: Math.max(0, Math.round(e.clientY - (r?.top ?? 0))) });
  };

  const sel = items.find((i) => i.id === selectedId) ?? null;
  const sr: Rect | null = sel ? (live && live.id === sel.id ? live : { id: sel.id, x: sel.x, y: sel.y, w: sel.w, h: sel.h }) : null;

  return (
    <div
      ref={canvas}
      className={`mood-canvas${over ? ' over' : ''}`}
      style={{ width: size.w, height: size.h }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) { props.onSelect(null); props.onEditing(null); } }}
      onDragOver={(e) => { if (hasFiles(e)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={(e) => { if (e.target === e.currentTarget) setOver(false); }}
      onDrop={drop}
    >
      {items.length === 0 && (
        <div className="mood-hint"><ImagePlus size={28} /><div>Drop pictures here, or paste them with Ctrl/Cmd+V</div></div>
      )}
      {items.map((it) => {
        const r = live && live.id === it.id ? live : it;
        const ref = it.noteId ? noteMap.get(it.noteId) : undefined;
        return (
          <MoodItemView
            key={it.id} id={it.id} kind={it.kind} src={it.imageDataUrl} caption={it.caption} text={it.text} color={it.color}
            z={it.z} x={r.x} y={r.y} w={r.w} h={r.h}
            selected={it.id === selectedId} editing={it.id === editingId}
            noteLabel={it.noteId ? (ref?.name ?? 'missing') : null} noteHref={ref ? noteHref(props.bookId, ref.note) : ''}
            onSelect={onSelect} onFront={onFront} onLive={onLive} onCommit={onCommit} onStartEdit={onStartEdit} onStopEdit={onStopEdit}
          />
        );
      })}
      {sel && sr && editingId !== sel.id && (
        <div className="mi-bar-wrap" style={{ left: sr.x, top: sr.y < 64 ? sr.y + sr.h + 34 : sr.y - 8 }} data-below={sr.y < 64 ? '1' : undefined}>
          <ItemBar
            key={sel.id} item={sel} notes={notes}
            onField={(patch) => props.onPatch(sel.id, patch)}
            onEditText={() => props.onEditing(sel.id)}
            onFront={() => onFront(sel.id)}
            onDuplicate={() => props.onDuplicate(sel.id)}
            onDelete={() => props.onDelete(sel.id)}
          />
        </div>
      )}
    </div>
  );
}
