import { useMemo, useState } from 'react';
import { Modal } from '../../ui';
import { looksLikeCharacter, type NoteRef } from '../useBookNotes';

interface Props {
  notes: NoteRef[];
  placed: Set<string>;
  onAdd: (noteIds: string[]) => void;
  onClose: () => void;
}

export default function AddPeopleModal({ notes, placed, onAdd, onClose }: Props) {
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const sections = useMemo(() => {
    const query = q.trim().toLowerCase();
    const filtered = notes.filter((r) => !query || r.name.toLowerCase().includes(query) || (r.board?.name ?? '').toLowerCase().includes(query));
    const build = (chars: boolean) => {
      const byBoard = new Map<string, NoteRef[]>();
      for (const r of filtered) {
        if (looksLikeCharacter(r) !== chars) continue;
        const key = r.board?.name ?? 'Unsorted';
        byBoard.set(key, [...(byBoard.get(key) ?? []), r]);
      }
      return [...byBoard.entries()];
    };
    return [{ title: 'Characters', groups: build(true) }, { title: 'Other notes', groups: build(false) }].filter((s) => s.groups.length);
  }, [notes, q]);

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <Modal
      title="Add people to the web"
      onClose={onClose}
      footer={<>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!picked.size} onClick={() => { onAdd([...picked]); onClose(); }}>
          Add {picked.size || ''} {picked.size === 1 ? 'person' : 'people'}
        </button>
      </>}
    >
      <input className="input" autoFocus placeholder="Search notes…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />
      <div className="web-checklist">
        {sections.length === 0 && <div className="web-muted">No notes match.</div>}
        {sections.map((s) => (
          <div key={s.title}>
            <div className="web-sec-title">{s.title}</div>
            {s.groups.map(([board, refs]) => (
              <div key={board}>
                <div className="web-board-title">{board}</div>
                {refs.map((r) => {
                  const isPlaced = placed.has(r.note.id);
                  return (
                    <label key={r.note.id} className={`web-check${isPlaced ? ' disabled' : ''}`}>
                      <input type="checkbox" checked={isPlaced || picked.has(r.note.id)} disabled={isPlaced} onChange={() => toggle(r.note.id)} />
                      <span>{r.name}</span>
                      {isPlaced && <em>on the web</em>}
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  );
}
