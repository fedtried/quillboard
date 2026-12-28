import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Pencil, Trash2, ExternalLink, Search } from 'lucide-react';
import type { MapPin } from '../../data/visualTypes';
import { noteHref, type NoteRef } from '../useBookNotes';
import { MAP_COLORS, PIN_ICON_NAMES, pinIcon } from './mapIcons';

const PLACE_BOARD = /world|location|place|map|setting/i;

interface PopProps { left: number; top: number; children: React.ReactNode; label: string }
export function PinPopover({ left, top, children, label }: PopProps) {
  return <div className="map-pop" role="dialog" aria-label={label} style={{ left, top }} onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()}>{children}</div>;
}

export function PinEditor({ pin, notes, onChange, onDone, onDelete }: { pin: MapPin; notes: NoteRef[]; onChange: (patch: Partial<MapPin>) => void; onDone: () => void; onDelete: () => void }) {
  const [q, setQ] = useState('');
  const [picking, setPicking] = useState(!pin.noteId);
  const linked = pin.noteId ? notes.find((n) => n.note.id === pin.noteId) : undefined;
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = notes.filter((n) => !needle || n.name.toLowerCase().includes(needle) || n.note.title.toLowerCase().includes(needle));
    const rank = (n: NoteRef) => (n.board && PLACE_BOARD.test(n.board.name) ? 0 : 1);
    return filtered.map((n, i) => ({ n, i })).sort((a, b) => rank(a.n) - rank(b.n) || a.i - b.i).map((x) => x.n).slice(0, 40);
  }, [notes, q]);

  return (
    <>
      <div className="map-pop-head">
        <strong>Place</strong>
        <button className="icon-btn" title="Done" aria-label="Done" onClick={onDone}><X size={16} /></button>
      </div>
      <div className="field">
        <label htmlFor="pin-label">Label</label>
        <input id="pin-label" className="input" autoFocus value={pin.label} placeholder="e.g. The Drowned Rat" onChange={(e) => onChange({ label: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && onDone()} />
      </div>
      <div className="field">
        <label>Icon</label>
        <div className="map-icon-grid" role="radiogroup" aria-label="Icon">
          {PIN_ICON_NAMES.map((name) => {
            const Icon = pinIcon(name);
            return <button key={name} role="radio" aria-checked={pin.icon === name} className={`icon-btn${pin.icon === name ? ' on' : ''}`} title={name} aria-label={name} onClick={() => onChange({ icon: name })}><Icon size={16} /></button>;
          })}
        </div>
      </div>
      <div className="field">
        <label>Colour</label>
        <div className="map-tb-group" role="radiogroup" aria-label="Pin colour">
          {MAP_COLORS.map((c) => <button key={c.value} role="radio" aria-checked={pin.color === c.value} className={`map-dot${pin.color === c.value ? ' on' : ''}`} style={{ background: c.value }} title={c.name} aria-label={c.name} onClick={() => onChange({ color: c.value })} />)}
        </div>
      </div>
      <div className="field">
        <label>Linked note</label>
        {!picking && (
          <div className="map-linked">
            <span className="grow">{linked ? linked.name : 'Note missing'}</span>
            <button className="btn sm" onClick={() => setPicking(true)}>Change</button>
            <button className="btn sm ghost" onClick={() => onChange({ noteId: null })}>Unlink</button>
          </div>
        )}
        {picking && (
          <>
            <div className="map-search"><Search size={14} /><input className="input" value={q} placeholder="Search your notes…" aria-label="Search notes" onChange={(e) => setQ(e.target.value)} /></div>
            <div className="map-notelist">
              {list.length === 0 && <div className="map-muted">No matching notes</div>}
              {list.map((n) => (
                <button key={n.note.id} className="map-noteitem" onClick={() => { onChange({ noteId: n.note.id, label: pin.label.trim() ? pin.label : n.name }); setPicking(false); setQ(''); }}>
                  <span>{n.name}</span><small>{n.board?.name ?? ''}</small>
                </button>
              ))}
            </div>
            {pin.noteId && <button className="btn sm ghost" onClick={() => setPicking(false)}>Cancel</button>}
          </>
        )}
      </div>
      <div className="map-pop-foot">
        <button className="btn danger sm" onClick={onDelete}><Trash2 size={14} /> Delete</button>
        <div className="grow" />
        <button className="btn primary sm" onClick={onDone}>Done</button>
      </div>
    </>
  );
}

export function PinCard({ pin, bookId, notes, onEdit, onDelete, onClose }: { pin: MapPin; bookId: string; notes: NoteRef[]; onEdit: () => void; onDelete: () => void; onClose: () => void }) {
  const Icon = pinIcon(pin.icon);
  const ref = pin.noteId ? notes.find((n) => n.note.id === pin.noteId) : undefined;
  const desc = ref?.note.description?.trim() ?? '';
  return (
    <>
      <div className="map-pop-head">
        <span className="map-card-badge" style={{ background: pin.color }}><Icon size={14} /></span>
        <strong className="grow">{pin.label || 'Unnamed place'}</strong>
        <button className="icon-btn" title="Close" aria-label="Close" onClick={onClose}><X size={16} /></button>
      </div>
      {pin.noteId && !ref && <p className="map-muted">Note missing. It may have been deleted.</p>}
      {ref && (
        <div className="map-card-note">
          <div className="map-card-title">{ref.name}</div>
          {desc && <p>{desc.length > 160 ? desc.slice(0, 160).trimEnd() + '…' : desc}</p>}
          <Link className="btn sm" to={noteHref(bookId, ref.note)}><ExternalLink size={14} /> Open note</Link>
        </div>
      )}
      {!pin.noteId && <p className="map-muted">Not linked to a note yet.</p>}
      <div className="map-pop-foot">
        <button className="btn sm" onClick={onEdit}><Pencil size={14} /> Edit</button>
        <button className="btn danger sm" onClick={onDelete}><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
}
