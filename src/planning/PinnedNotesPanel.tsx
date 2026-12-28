import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pin, X, ExternalLink } from 'lucide-react';
import { db } from '../data/db';
import './planning.css';

export default function PinnedNotesPanel({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const notes = useLiveQuery(async () => {
    const boards = await db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).toArray();
    const ids = boards.map((b) => b.id);
    if (!ids.length) return [];
    const list = await db.notes.where('boardId').anyOf(ids).filter((n) => n.pinned && !n.trashedAt).toArray();
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [bookId]) ?? [];

  return (
    <div className="panel pl-pinned-panel">
      <div className="panel-head">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Pin size={14} /> Pinned notes</span>
        <button className="icon-btn" onClick={onClose} title="Close pinned notes" aria-label="Close pinned notes"><X size={16} /></button>
      </div>
      <div className="panel-body">
        {notes.length === 0 && <div className="muted" style={{ fontSize: 13 }}>No pinned notes yet. Pin a note to keep it handy while you write.</div>}
        {notes.map((n) => {
          const rows = [...n.attributes, ...n.groups.flatMap((g) => g.attributes)].filter((a) => a.key || a.value);
          return (
            <div key={n.id} className="card pl-pin-card">
              <div className="pl-pin-title">
                <span>{n.title || 'Untitled note'}</span>
                <Link className="icon-btn" to={`/book/${bookId}/board/${n.boardId}/note/${n.id}`} title="Open note"><ExternalLink size={14} /></Link>
              </div>
              {n.description && <div className="pl-pin-desc">{n.description}</div>}
              {rows.length > 0 && (
                <div className="pl-pin-attrs">
                  {rows.slice(0, 12).map((a) => <div key={a.id}><b>{a.key || '—'}:</b> {a.value}</div>)}
                  {rows.length > 12 && <div className="faint">+{rows.length - 12} more</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
