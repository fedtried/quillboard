// Form pieces for lessons: auto-growing inputs, bound/unbound field rows, and the "Saving into" note picker.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ExternalLink, Plus, Search } from 'lucide-react';
import { Dropdown, Modal } from '../ui';
import type { Note, ID } from '../data/types';
import { noteHref, type NoteRef } from '../visual/useBookNotes';
import { candidatesFor, KIND_LABEL, readBound, type Bind } from './binding';
import { useAnswerField, useBoundField } from './useLesson';
import type { GuideField, NoteKind } from './types';

interface ControlProps {
  field: GuideField;
  text: string;
  onChange: (v: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  id: string;
}

function Control({ field, text, onChange, onFocus, onBlur, id }: ControlProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Auto-grow: reset then match content height.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
  }, [text]);
  if (!field.multiline) {
    return <input id={id} className="input guide-input" value={text} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} onFocus={onFocus} onBlur={onBlur} />;
  }
  return <textarea id={id} ref={ref} rows={2} className="input guide-input guide-textarea" value={text} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} onFocus={onFocus} onBlur={onBlur} />;
}

function Shell({ field, id, saved, extra, children }: { field: GuideField; id: string; saved: boolean; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="guide-field">
      <div className="guide-field-head">
        <label htmlFor={id}>{field.label}</label>
        <span className={`guide-saved${saved ? ' on' : ''}`} aria-live="polite">{saved ? <><Check size={12} /> Saved</> : ''}</span>
        {extra}
      </div>
      {field.help && <div className="guide-help">{field.help}</div>}
      {children}
    </div>
  );
}

/** Field stored with the lesson. Keyed by the parent on field id. */
export function AnswerField({ bookId, lessonId, field, current }: { bookId: ID; lessonId: string; field: GuideField; current: string }) {
  const f = useAnswerField(bookId, lessonId, field.id, current);
  const id = `gf-${lessonId}-${field.id}`;
  return (
    <Shell field={field} id={id} saved={f.saved}>
      <Control field={field} id={id} text={f.text} onChange={f.onChange} onFocus={f.onFocus} onBlur={f.onBlur} />
    </Shell>
  );
}

/** Field stored in an attribute of a planning note. Parent must key it by note id so a switch flushes the old note first. */
export function BoundField({ bookId, lessonId, field, note, onSaved }: { bookId: ID; lessonId: string; field: GuideField; note: Note; onSaved: () => void }) {
  const bind = field.bind as Bind;
  const f = useBoundField(note.id, readBound(note, bind), bind);
  const id = `gf-${lessonId}-${field.id}`;
  const savedCb = useRef(onSaved);
  savedCb.current = onSaved;
  // After the first successful save, the parent pins the note choice so it can't flip later.
  useEffect(() => { if (f.saved) savedCb.current(); }, [f.saved]);
  return (
    <Shell field={field} id={id} saved={f.saved}
      extra={<Link className="guide-open-note" to={noteHref(bookId, note)} target="_blank" rel="noreferrer" title="Open this note in Planning"><ExternalLink size={11} /> Open note</Link>}>
      <Control field={field} id={id} text={f.text} onChange={f.onChange} onFocus={f.onFocus} onBlur={f.onBlur} />
    </Shell>
  );
}

/** "Saving into: [note ▾]" picker for one kind. */
export function BindPicker({ kind, notes, current, onPick, onCreate }: {
  kind: NoteKind; notes: NoteRef[]; current: NoteRef | undefined; onPick: (noteId: ID) => void; onCreate: () => void;
}) {
  const [other, setOther] = useState(false);
  const cands = candidatesFor(kind, notes);
  if (!current) {
    return (
      <div className="guide-bind">
        <span className="muted">No {KIND_LABEL[kind]} note yet.</span>
        <button className="btn sm primary" onClick={onCreate}><Plus size={13} /> Create a {KIND_LABEL[kind]} note</button>
        {notes.length > 0 && <button className="btn sm ghost" onClick={() => setOther(true)}>Use another note…</button>}
        {other && <NotePickerModal notes={notes} onPick={(id) => { setOther(false); onPick(id); }} onClose={() => setOther(false)} />}
      </div>
    );
  }
  return (
    <div className="guide-bind">
      <span className="muted">Saving into</span>
      <Dropdown trigger={(open) => (
        <button className="btn sm" onClick={open} aria-haspopup="menu"><strong>{current.name}</strong><ChevronDown size={13} /></button>
      )}>
        {(close) => (
          <>
            {cands.length > 0 && <div className="menu-label">{KIND_LABEL[kind]} notes</div>}
            {cands.map((c) => (
              <button key={c.note.id} className="menu-item" onClick={() => { close(); onPick(c.note.id); }}>
                <span style={{ width: 14 }}>{c.note.id === current.note.id && <Check size={13} />}</span>{c.name}
              </button>
            ))}
            {cands.length > 0 && <div className="menu-sep" />}
            <button className="menu-item" onClick={() => { close(); setOther(true); }}><Search size={13} /> Other note…</button>
            <button className="menu-item" onClick={() => { close(); onCreate(); }}><Plus size={13} /> Create a new one</button>
          </>
        )}
      </Dropdown>
      {other && <NotePickerModal notes={notes} onPick={(id) => { setOther(false); onPick(id); }} onClose={() => setOther(false)} />}
    </div>
  );
}

function NotePickerModal({ notes, onPick, onClose }: { notes: NoteRef[]; onPick: (id: ID) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const shown = notes.filter((n) => `${n.name} ${n.board?.name ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal title="Choose a note" onClose={onClose}>
      <input className="input" autoFocus placeholder="Search your notes" aria-label="Search notes" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="guide-picker-list">
        {shown.length === 0 && <div className="muted small" style={{ padding: 12 }}>No notes match.</div>}
        {shown.map((n) => (
          <button key={n.note.id} className="menu-item" onClick={() => onPick(n.note.id)}>
            <span className="grow">{n.name}</span><span className="muted small">{n.board?.name}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
