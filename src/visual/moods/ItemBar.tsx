import { useMemo, useState } from 'react';
import { BringToFront, Copy, Link2, MessageSquareText, Pencil, Trash2, X } from 'lucide-react';
import type { MoodItem } from '../../data/visualTypes';
import type { NoteRef } from '../useBookNotes';
import DraftText from './DraftText';
import { NOTE_COLORS, isHex } from './actions';

interface Props {
  item: MoodItem;
  notes: NoteRef[];
  onField: (patch: Partial<Pick<MoodItem, 'caption' | 'color' | 'noteId'>>) => void;
  onEditText: () => void;
  onFront: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export default function ItemBar({ item, notes, onField, onEditText, onFront, onDuplicate, onDelete }: Props) {
  const [mode, setMode] = useState<null | 'caption' | 'note'>(null);
  const [q, setQ] = useState('');
  const toggle = (m: 'caption' | 'note') => setMode((c) => (c === m ? null : m));
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return notes.filter((n) => !s || n.name.toLowerCase().includes(s) || n.note.title.toLowerCase().includes(s)).slice(0, 8);
  }, [notes, q]);
  const colour = item.color && isHex(item.color) ? item.color : '#888888';
  return (
    <div className="mi-bar-box" onPointerDown={(e) => e.stopPropagation()}>
      <div className="mi-bar">
        {item.kind === 'text' && <>
          <button title="Edit text" aria-label="Edit text" onClick={onEditText}><Pencil size={15} /></button>
          {NOTE_COLORS.map((c) => (
            <button key={c} className={`mi-dot${item.color === c ? ' on' : ''}`} style={{ background: c }} title={`Note colour ${c}`} aria-label={`Note colour ${c}`} onClick={() => onField({ color: c })} />
          ))}
        </>}
        {item.kind === 'color' && <>
          <input type="color" value={colour} onChange={(e) => onField({ color: e.target.value })} title="Pick colour" aria-label="Pick colour" />
          <DraftText className="mi-hex" value={(item.color ?? '').toUpperCase()} ariaLabel="Hex colour" onCommit={(v) => { const t = v.trim().startsWith('#') ? v.trim() : `#${v.trim()}`; if (isHex(t)) onField({ color: t.toLowerCase() }); }} />
        </>}
        <button className={mode === 'caption' || item.caption ? 'on' : ''} title="Caption" aria-label="Edit caption" onClick={() => toggle('caption')}><MessageSquareText size={15} /></button>
        <button className={mode === 'note' || item.noteId ? 'on' : ''} title="Link to a planning note" aria-label="Link to a planning note" onClick={() => toggle('note')}><Link2 size={15} /></button>
        <span className="mi-sep" />
        <button title="Bring to front" aria-label="Bring to front" onClick={onFront}><BringToFront size={15} /></button>
        <button title="Duplicate" aria-label="Duplicate" onClick={onDuplicate}><Copy size={15} /></button>
        <button className="danger" title="Delete" aria-label="Delete" onClick={onDelete}><Trash2 size={15} /></button>
      </div>
      {mode === 'caption' && (
        <div className="mi-pop">
          <DraftText autoFocus className="input" value={item.caption} placeholder="Caption…" ariaLabel="Caption" onCommit={(v) => onField({ caption: v })} onDone={() => setMode(null)} />
        </div>
      )}
      {mode === 'note' && (
        <div className="mi-pop">
          <input autoFocus className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search planning notes…" aria-label="Search planning notes" />
          <div className="mi-list">
            {matches.map((n) => (
              <button key={n.note.id} className={`menu-item${item.noteId === n.note.id ? ' on' : ''}`} onClick={() => { onField({ noteId: n.note.id }); setMode(null); }}>
                {n.name}{n.board && <span className="faint"> · {n.board.name}</span>}
              </button>
            ))}
            {matches.length === 0 && <div className="faint" style={{ padding: 8, fontSize: 12 }}>No notes found</div>}
          </div>
          {item.noteId && <button className="btn sm ghost" onClick={() => { onField({ noteId: null }); setMode(null); }}><X size={13} /> Remove link</button>}
        </div>
      )}
    </div>
  );
}
