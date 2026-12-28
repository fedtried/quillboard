import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, StickyNote } from 'lucide-react';
import { db } from '../data/db';
import { docToText } from '../data/text';
import { Modal } from '../ui';

/** Full-text search across chapters and notes of one book. */
export default function SearchModal({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]) ?? [];
  const boards = useLiveQuery(() => db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).toArray(), [bookId]) ?? [];
  const notes = useLiveQuery(async () => {
    const ids = boards.map((b) => b.id);
    return ids.length ? db.notes.where('boardId').anyOf(ids).filter((n) => !n.trashedAt).toArray() : [];
  }, [boards]) ?? [];

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    const out: { kind: 'chapter' | 'note'; id: string; title: string; snippet: string; to: string }[] = [];
    const snip = (text: string) => {
      const i = text.toLowerCase().indexOf(needle);
      if (i < 0) return '';
      const s = Math.max(0, i - 50);
      return (s > 0 ? '…' : '') + text.slice(s, i + needle.length + 70).replace(/\s+/g, ' ') + '…';
    };
    for (const c of chapters) {
      const text = docToText(c.content);
      if (c.title.toLowerCase().includes(needle) || text.toLowerCase().includes(needle)) {
        out.push({ kind: 'chapter', id: c.id, title: c.title, snippet: snip(text) || snip(c.title), to: `/book/${bookId}/chapter/${c.id}` });
      }
    }
    for (const n of notes) {
      const text = [n.title, n.description, docToText(n.content), ...n.attributes.map((a) => `${a.key} ${a.value}`), ...n.groups.flatMap((g) => g.attributes.map((a) => `${a.key} ${a.value}`)), ...n.qa.map((x) => `${x.question} ${x.answer}`)].join(' ');
      if (text.toLowerCase().includes(needle)) {
        out.push({ kind: 'note', id: n.id, title: n.title, snippet: snip(text), to: `/book/${bookId}/board/${n.boardId}/note/${n.id}` });
      }
    }
    return out.slice(0, 40);
  }, [q, chapters, notes, bookId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && results[0]) { nav(results[0].to); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [results, nav, onClose]);

  return (
    <Modal title="Search" onClose={onClose}>
      <input autoFocus className="input" placeholder="Search chapters and notes…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {q.trim().length >= 2 && results.length === 0 && <div className="muted small">No matches.</div>}
        {results.map((r) => (
          <button key={r.kind + r.id} className="menu-item" style={{ alignItems: 'flex-start' }} onClick={() => { nav(r.to); onClose(); }}>
            {r.kind === 'chapter' ? <BookOpen size={16} style={{ marginTop: 2, flexShrink: 0 }} /> : <StickyNote size={16} style={{ marginTop: 2, flexShrink: 0 }} />}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 500 }}>{r.title}</div>
              {r.snippet && <div className="muted small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.snippet}</div>}
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}
