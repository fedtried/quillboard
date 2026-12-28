import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Modal, Confirm } from '../../ui';
import { db } from '../../data/db';
import { now } from '../../data/ids';
import type { Chapter } from '../../data/types';
import type { StoryCard, StoryColumn } from '../../data/visualTypes';
import { displayName, looksLikeCharacter, type NoteRef } from '../useBookNotes';
import Avatar from './Avatar';
import { LANE_COLORS } from './templates';

interface Props {
  card: StoryCard;
  columns: StoryColumn[];
  notes: NoteRef[];
  chapters: Chapter[];
  onClose: () => void;
}

type Draft = Pick<StoryCard, 'title' | 'text' | 'color' | 'noteId' | 'chapterId' | 'characterIds' | 'columnId'>;

export default function CardEditor({ card, columns, notes, chapters, onClose }: Props) {
  const [draft, setDraft] = useState<Draft>(() => ({ title: card.title, text: card.text, color: card.color, noteId: card.noteId ?? null, chapterId: card.chapterId ?? null, characterIds: card.characterIds ?? [], columnId: card.columnId }));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const latest = useRef(draft);
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const startColumn = useRef(card.columnId);

  const flush = async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const d = latest.current;
    const patch: Partial<StoryCard> = { ...d, updatedAt: now() };
    if (d.columnId !== startColumn.current) {
      const inLane = await db.storyCards.where('columnId').equals(d.columnId).toArray();
      patch.order = inLane.reduce((m, c) => Math.max(m, c.order), -1) + 1;
      startColumn.current = d.columnId;
    }
    await db.storyCards.update(card.id, patch);
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  // Never lose edits: flush when the editor unmounts.
  useEffect(() => () => { void flushRef.current(); }, []);

  const change = (patch: Partial<Draft>) => {
    latest.current = { ...latest.current, ...patch };
    setDraft(latest.current);
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flushRef.current(); }, 300);
  };

  const done = async () => { await flush(); onClose(); };
  const remove = async () => {
    dirty.current = false;
    window.clearTimeout(timer.current);
    await db.storyCards.delete(card.id);
    onClose();
  };

  const lane = columns.find((c) => c.id === draft.columnId);
  const noteById = useMemo(() => new Map(notes.map((r) => [r.note.id, r])), [notes]);
  const linked = draft.noteId ? noteById.get(draft.noteId) : undefined;

  const [q, setQ] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    return notes.filter((r) => !s || r.name.toLowerCase().includes(s) || r.note.title.toLowerCase().includes(s)).slice(0, 8);
  }, [notes, q]);

  const available = notes.filter((r) => !draft.characterIds.includes(r.note.id));
  const people = available.filter(looksLikeCharacter);
  const others = available.filter((r) => !looksLikeCharacter(r));

  return (
    <Modal title="Edit card" onClose={() => { void done(); }} wide footer={<>
      <button className="btn danger" style={{ marginRight: 'auto' }} onClick={() => setConfirmDelete(true)}>Delete card</button>
      <button className="btn primary" onClick={() => { void done(); }}>Done</button>
    </>}>
      <div className="field"><label htmlFor="st-title">Title</label>
        <input id="st-title" className="input" autoFocus value={draft.title} placeholder="What happens?" onChange={(e) => change({ title: e.target.value })} /></div>
      <div className="field"><label htmlFor="st-text">Text</label>
        <textarea id="st-text" className="input" rows={5} value={draft.text} placeholder="Details, stakes, what changes..." onChange={(e) => change({ text: e.target.value })} /></div>

      <div className="field"><label>Colour</label>
        <div className="st-swatches">
          <button className={`st-swatch lane${draft.color ? '' : ' on'}`} style={{ background: lane?.color ?? '#999' }} onClick={() => change({ color: undefined })} aria-label="Use the lane colour" title="Lane colour"><span>L</span></button>
          {LANE_COLORS.map((c) => <button key={c} className={`st-swatch${draft.color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => change({ color: c })} aria-label={`Colour ${c}`} title={c} />)}
        </div></div>

      <div className="st-grid2">
        <div className="field"><label htmlFor="st-lane">Lane</label>
          <select id="st-lane" className="input" value={draft.columnId} onChange={(e) => change({ columnId: e.target.value })}>
            {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="st-chapter">Chapter</label>
          <select id="st-chapter" className="input" value={draft.chapterId ?? ''} onChange={(e) => change({ chapterId: e.target.value || null })}>
            <option value="">No chapter</option>
            {draft.chapterId && !chapters.some((c) => c.id === draft.chapterId) && <option value={draft.chapterId}>Missing chapter</option>}
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.title || 'Untitled chapter'}</option>)}
          </select></div>
      </div>

      <div className="field"><label htmlFor="st-note">Linked planning note</label>
        {draft.noteId ? (
          <div className="row"><span className={`st-chip big${linked ? '' : ' missing'}`}>{linked ? displayName(linked.note) : 'Note missing'}</span>
            <button className="icon-btn" onClick={() => change({ noteId: null })} aria-label="Unlink note" title="Unlink note"><X size={15} /></button></div>
        ) : (
          <div className="st-picker">
            <input id="st-note" className="input" value={q} placeholder="Search notes..." onChange={(e) => setQ(e.target.value)} onFocus={() => setPickerOpen(true)} onBlur={() => setPickerOpen(false)} />
            {pickerOpen && (
              <div className="st-picker-list" onMouseDown={(e) => e.preventDefault()}>
                {matches.length === 0 && <div className="muted small" style={{ padding: 8 }}>No notes found</div>}
                {matches.map((r) => <button key={r.note.id} className="menu-item" onClick={() => { change({ noteId: r.note.id }); setQ(''); setPickerOpen(false); }}>{r.name}<span className="faint small" style={{ marginLeft: 'auto' }}>{r.board?.name}</span></button>)}
              </div>
            )}
          </div>
        )}</div>

      <div className="field"><label htmlFor="st-chars">Characters in this scene</label>
        <div className="st-charchips">
          {draft.characterIds.map((id) => {
            const r = noteById.get(id);
            return (
              <span key={id} className={`st-chip big${r ? '' : ' missing'}`}>
                <Avatar note={r?.note} name={r ? r.name : 'Missing'} size={18} />{r ? r.name : 'Note missing'}
                <button className="st-x" aria-label={`Remove ${r ? r.name : 'missing character'}`} onClick={() => change({ characterIds: draft.characterIds.filter((x) => x !== id) })}><X size={12} /></button>
              </span>
            );
          })}
        </div>
        <select id="st-chars" className="input" value="" onChange={(e) => e.target.value && change({ characterIds: [...draft.characterIds, e.target.value] })}>
          <option value="">Add a character...</option>
          {people.length > 0 && <optgroup label="Characters">{people.map((r) => <option key={r.note.id} value={r.note.id}>{r.name}</option>)}</optgroup>}
          {others.length > 0 && <optgroup label="Other notes">{others.map((r) => <option key={r.note.id} value={r.note.id}>{r.name}</option>)}</optgroup>}
        </select></div>

      {confirmDelete && <Confirm title="Delete card" danger confirmLabel="Delete" message="Delete this card? This cannot be undone." onCancel={() => setConfirmDelete(false)} onConfirm={() => { void remove(); }} />}
    </Modal>
  );
}
