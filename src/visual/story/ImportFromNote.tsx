import { useMemo, useState } from 'react';
import { Modal } from '../../ui';
import { displayName, type NoteRef } from '../useBookNotes';
import { buildPlan, looksLikeOutline, type PlanLane } from './storyOps';

interface Props { notes: NoteRef[]; onImport: (noteId: string, plan: PlanLane[]) => void; onClose: () => void }

export default function ImportFromNote({ notes, onImport, onClose }: Props) {
  const [showAll, setShowAll] = useState(false);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const list = useMemo(() => (showAll ? notes : notes.filter((r) => looksLikeOutline(r.note))), [notes, showAll]);
  const picked = notes.find((r) => r.note.id === noteId);
  const plan = useMemo(() => (picked ? buildPlan(picked.note) : []), [picked]);
  const chosen = plan.filter((l) => !skip.has(l.name));
  const cardTotal = chosen.reduce((n, l) => n + l.cards.length, 0);

  const toggle = (name: string) => setSkip((s) => { const n = new Set(s); if (n.has(name)) n.delete(name); else n.add(name); return n; });

  return (
    <Modal title="Import from a plot note" onClose={onClose} wide footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={!picked || !chosen.length} onClick={() => picked && onImport(picked.note.id, chosen)}>Import {chosen.length} lane{chosen.length === 1 ? '' : 's'}, {cardTotal} card{cardTotal === 1 ? '' : 's'}</button>
    </>}>
      <div className="st-import">
        <div className="st-import-list">
          <label className="row small muted" style={{ marginBottom: 8 }}><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show every note</label>
          {list.length === 0 && <div className="muted small">No plot outlines found. Tick "Show every note" to pick any note.</div>}
          {list.map((r) => (
            <button key={r.note.id} className={`st-import-item${r.note.id === noteId ? ' on' : ''}`} onClick={() => { setNoteId(r.note.id); setSkip(new Set()); }}>
              <span>{displayName(r.note)}</span>
              <span className="faint small">{r.board?.name ?? ''}</span>
            </button>
          ))}
        </div>
        <div className="st-import-preview">
          {!picked && <div className="muted small">Choose a note to preview. Each group becomes a lane and each attribute a card.</div>}
          {picked && plan.length === 0 && <div className="muted small">This note has no groups or filled attributes to import.</div>}
          {plan.map((l) => (
            <div key={l.name} className={`st-prev-lane${skip.has(l.name) ? ' off' : ''}`}>
              <label className="row"><input type="checkbox" checked={!skip.has(l.name)} onChange={() => toggle(l.name)} /><strong>{l.name}</strong><span className="faint small">{l.cards.length} cards</span></label>
              <ul>
                {l.cards.slice(0, 8).map((c, i) => <li key={i}><span>{c.title}</span>{c.text && <span className="faint">: {c.text.length > 60 ? c.text.slice(0, 60) + '...' : c.text}</span>}</li>)}
                {l.cards.length > 8 && <li className="faint">and {l.cards.length - 8} more</li>}
              </ul>
            </div>
          ))}
          {picked && <p className="faint small">Lanes with a name that already exists are merged: new cards go after the existing ones.</p>}
        </div>
      </div>
    </Modal>
  );
}
