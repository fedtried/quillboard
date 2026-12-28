import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { RotateCcw, Trash2 } from 'lucide-react';
import { db } from '../data/db';
import { useBook } from './BookContext';
import {
  restoreChapter, deleteChapterForever, restoreNote, deleteNoteForever, restoreFolder, deleteFolderForever, restoreBoard, deleteBoardForever,
} from '../data/repo';
import { Confirm } from '../ui';
import type { Folder, Note } from '../data/types';

export default function TrashView() {
  const { book, setSidebar, setRightRail, setPanel, setTopbar } = useBook();
  useEffect(() => {
    setSidebar(<div><div className="sidebar-head">Trash</div><div className="tree-empty">Items stay here until you delete them forever.</div></div>);
    setRightRail(null); setPanel(null);
    setTopbar(<div className="topbar"><div className="crumbs"><span className="cur">Trash</span></div></div>);
  }, [setSidebar, setRightRail, setPanel, setTopbar]);

  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(book.id).filter((c) => !!c.trashedAt).toArray(), [book.id]) ?? [];
  const boards = useLiveQuery(() => db.boards.where('bookId').equals(book.id).toArray(), [book.id]) ?? [];
  const boardIds = boards.map((b) => b.id);
  const trashedBoards = boards.filter((b) => b.trashedAt);
  const folders = useLiveQuery(async (): Promise<Folder[]> => boardIds.length ? db.folders.where("boardId").anyOf(boardIds).filter((f) => !!f.trashedAt).toArray() : [], [boardIds.join()]) ?? [];
  const notes = useLiveQuery(async (): Promise<Note[]> => boardIds.length ? db.notes.where("boardId").anyOf(boardIds).filter((n) => !!n.trashedAt).toArray() : [], [boardIds.join()]) ?? [];
  const [confirm, setConfirm] = useState<null | { label: string; run: () => Promise<void> }>(null);

  const items = [
    ...chapters.map((c) => ({ id: c.id, kind: 'Chapter', title: c.title, at: c.trashedAt!, restore: () => restoreChapter(c.id), del: () => deleteChapterForever(c.id) })),
    ...trashedBoards.map((b) => ({ id: b.id, kind: 'Board', title: b.name, at: b.trashedAt!, restore: () => restoreBoard(b.id), del: () => deleteBoardForever(b.id) })),
    ...folders.map((f) => ({ id: f.id, kind: 'Folder', title: f.name, at: f.trashedAt!, restore: () => restoreFolder(f.id), del: () => deleteFolderForever(f.id) })),
    ...notes.map((n) => ({ id: n.id, kind: 'Note', title: n.title, at: n.trashedAt!, restore: () => restoreNote(n.id), del: () => deleteNoteForever(n.id) })),
  ].sort((a, b) => b.at - a.at);

  if (items.length === 0) return <div className="empty"><div><Trash2 size={32} /><h2>Trash is empty</h2><div>Deleted chapters, boards, folders and notes land here.</div></div></div>;

  return (
    <div style={{ maxWidth: 800, margin: '32px auto', padding: '0 24px' }}>
      <div className="row" style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, margin: 0 }} className="grow">Trash</h1>
        <button className="btn danger sm" onClick={() => setConfirm({ label: `Delete all ${items.length} items forever`, run: async () => { for (const i of items) await i.del(); } })}>Empty trash</button>
      </div>
      <div className="card">
        {items.map((i, idx) => (
          <div key={i.kind + i.id} className="row" style={{ padding: '10px 16px', borderTop: idx ? '1px solid var(--border)' : undefined }}>
            <span className="small muted" style={{ width: 60 }}>{i.kind}</span>
            <span className="grow">{i.title}</span>
            <span className="small faint">{new Date(i.at).toLocaleDateString()}</span>
            <button className="btn sm" onClick={i.restore}><RotateCcw size={14} /> Restore</button>
            <button className="btn sm danger" onClick={() => setConfirm({ label: `Delete "${i.title}" forever`, run: i.del })}>Delete</button>
          </div>
        ))}
      </div>
      {confirm && <Confirm title={confirm.label} message="This cannot be undone." confirmLabel="Delete forever" danger onCancel={() => setConfirm(null)} onConfirm={async () => { await confirm.run(); setConfirm(null); }} />}
    </div>
  );
}
