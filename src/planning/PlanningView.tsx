import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Editor } from '@tiptap/core';
import { Undo2, Redo2, Pin, CheckSquare } from 'lucide-react';
import { useBook } from '../shell/BookContext';
import { db } from '../data/db';
import { Confirm } from '../ui';
import {
  createFolder, createNote, duplicateNote, moveFolder, moveNote, trashBoard, trashFolder, trashNote, updateBoard, updateFolder, updateNote,
} from '../data/repo';
import type { Folder, Note, NoteTemplate } from '../data/types';
import PlanningSidebar from './Sidebar';
import ItemsPage from './ItemsPage';
import NotePage from './NotePage';
import PinnedNotesPanel from './PinnedNotesPanel';
import { MoveModal, NameModal, type ItemActions, type ItemRef } from './shared';
import './planning.css';

function UndoRedo({ editor }: { editor: Editor | null }) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const f = () => set((x) => x + 1);
    editor.on('transaction', f);
    return () => { editor.off('transaction', f); };
  }, [editor]);
  return (
    <>
      <button className="icon-btn" title="Undo" aria-label="Undo" disabled={!editor || !editor.can().undo()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={16} /></button>
      <button className="icon-btn" title="Redo" aria-label="Redo" disabled={!editor || !editor.can().redo()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={16} /></button>
    </>
  );
}

type Pending = { type: 'move' | 'delete'; items: ItemRef[] } | null;

export default function PlanningView() {
  const { bookId: bookIdParam = '', boardId: boardIdParam = '' } = useParams();
  useEffect(() => { if (bookIdParam && boardIdParam) try { localStorage.setItem(`qb-last-board-${bookIdParam}`, boardIdParam); } catch { /* ignore */ } }, [bookIdParam, boardIdParam]);
  const { boardId = '', folderId, noteId } = useParams();
  const { book, setSidebar, setTopbar, setRightRail, setPanel } = useBook();
  const nav = useNavigate();

  const boards = useLiveQuery(() => db.boards.where('bookId').equals(book.id).filter((b) => !b.trashedAt).toArray(), [book.id]);
  const folders = useLiveQuery(() => db.folders.where('boardId').equals(boardId).filter((f) => !f.trashedAt).toArray(), [boardId]);
  const notes = useLiveQuery(() => db.notes.where('boardId').equals(boardId).filter((n) => !n.trashedAt).toArray(), [boardId]);
  // Everything in the book, for the Move dialog and pinned count.
  const allFolders = useLiveQuery(async () => {
    const ids = (await db.boards.where('bookId').equals(book.id).filter((b) => !b.trashedAt).toArray()).map((b) => b.id);
    return ids.length ? db.folders.where('boardId').anyOf(ids).filter((f) => !f.trashedAt).toArray() : [];
  }, [book.id]);
  const pinnedCount = useLiveQuery(async () => {
    const ids = (await db.boards.where('bookId').equals(book.id).filter((b) => !b.trashedAt).toArray()).map((b) => b.id);
    return ids.length ? db.notes.where('boardId').anyOf(ids).filter((n) => n.pinned && !n.trashedAt).count() : 0;
  }, [book.id]) ?? 0;

  const board = boards?.find((b) => b.id === boardId);
  const note = noteId ? notes?.find((n) => n.id === noteId) : undefined;
  const folderIdEff = folderId ?? note?.folderId ?? null;
  const folder = folderId ? folders?.find((f) => f.id === folderId) ?? null : null;

  const [editor, setEditor] = useState<Editor | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [nameModal, setNameModal] = useState<ItemRef | 'board' | 'folder-settings' | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  // Remember whether the pinned panel is open across boards and reloads (default: closed).
  const [pinnedOpen, setPinnedOpenState] = useState(() => { try { return localStorage.getItem('qb-pinned-open') === '1'; } catch { return false; } });
  const setPinnedOpen = (v: boolean | ((o: boolean) => boolean)) => setPinnedOpenState((o) => { const n = typeof v === 'function' ? v(o) : v; try { localStorage.setItem('qb-pinned-open', n ? '1' : '0'); } catch { /* ignore */ } return n; });
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmBoard, setConfirmBoard] = useState(false);
  const modeKey = `qb-board-${boardId}-mode`;
  const readMode = (): 'grid' | 'list' => { try { return localStorage.getItem(modeKey) === 'list' ? 'list' : 'grid'; } catch { return 'grid'; } };
  const [rootMode, setRootMode] = useState<'grid' | 'list'>(readMode);
  useEffect(() => setRootMode(readMode()), [boardId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSelectMode(false); setSelected(new Set()); }, [boardId, folderId, noteId]);

  const data = useRef({ boards, folders, notes, boardId, bookId: book.id, folderIdEff });
  data.current = { boards, folders, notes, boardId, bookId: book.id, folderIdEff };

  const base = `/book/${book.id}`;
  const itemPath = (kind: 'note' | 'folder', id: string) => `${base}/board/${data.current.boardId}/${kind}/${id}`;

  const addNote = async (t?: NoteTemplate) => {
    const n = await createNote(data.current.boardId, data.current.folderIdEff, t);
    nav(itemPath('note', n.id));
  };
  const addFolder = async () => {
    const f = await createFolder(data.current.boardId, data.current.folderIdEff);
    setRenamingId(f.id);
    nav(itemPath('folder', f.id));
  };

  const actions: ItemActions = useMemo(() => ({
    open: (i) => nav(itemPath(i.kind, i.id)),
    rename: (i) => setNameModal(i),
    duplicate: (id) => { duplicateNote(id); },
    move: (items) => setPending({ type: 'move', items }),
    remove: (items) => setPending({ type: 'delete', items }),
    togglePin: (n) => { updateNote(n.id, { pinned: !n.pinned }); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [nav, book.id]);

  const doMove = async (destBoard: string, destFolder: string | null) => {
    if (!pending) return;
    const items = pending.items;
    setPending(null);
    for (const i of items) await (i.kind === 'note' ? moveNote(i.id, destBoard, destFolder) : moveFolder(i.id, destBoard, destFolder));
    setSelected(new Set());
    const cur = noteId ?? folderId;
    if (cur && items.some((i) => i.id === cur)) nav(`${base}/board/${destBoard}/${noteId ? 'note' : 'folder'}/${cur}`);
  };
  const doDelete = async () => {
    if (!pending) return;
    const items = pending.items;
    setPending(null);
    for (const i of items) await (i.kind === 'note' ? trashNote(i.id) : trashFolder(i.id));
    setSelected(new Set());
    const cur = noteId ?? folderId;
    if (cur && items.some((i) => i.id === cur)) nav(`${base}/board/${boardId}`);
  };

  // Shell slots
  useEffect(() => { setRightRail(null); setPanel(null); }, [setRightRail, setPanel]);
  useEffect(() => () => { setSidebar(null); setTopbar(null); }, [setSidebar, setTopbar]);

  useEffect(() => {
    if (!board || !folders || !notes) { setSidebar(null); return; }
    setSidebar(
      <PlanningSidebar board={board} folders={folders} notes={notes} activeFolderId={folderIdEff} activeNoteId={noteId ?? null}
        actions={actions} onNewNote={() => addNote()} onNewFolder={addFolder} onTemplate={(t) => addNote(t)}
        onRenameBoard={() => setNameModal('board')} onDeleteBoard={() => setConfirmBoard(true)}
        renamingId={renamingId} onRenamed={() => setRenamingId(null)} />,
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, folders, notes, folderIdEff, noteId, actions, renamingId]);

  useEffect(() => {
    if (!board || !folders || !notes) { setTopbar(null); return; }
    const chain: Folder[] = [];
    let c = folderIdEff;
    while (c) { const f = folders.find((x) => x.id === c); if (!f) break; chain.unshift(f); c = f.parentId; }
    const onNote = !!note;
    const cur: Note | undefined = note;
    setTopbar(
      <div className="topbar">
        <UndoRedo editor={onNote ? editor : null} />
        <div className="crumbs">
          {onNote || chain.length ? <Link to={`${base}/board/${boardId}`}>{board.name}</Link> : <span className="cur">{board.name}</span>}
          {chain.map((f, i) => {
            const last = i === chain.length - 1 && !onNote;
            return (<span key={f.id} style={{ display: 'contents' }}><span>›</span>{last ? <span className="cur">{f.name}</span> : <Link to={itemPath('folder', f.id)}>{f.name}</Link>}</span>);
          })}
          {cur && <><span>›</span><span className="cur">{cur.title || 'Untitled note'}</span></>}
        </div>
        <div className="grow" />
        {cur && (<>
          <button className="btn sm" onClick={() => duplicateNote(cur.id)}>Duplicate</button>
          <button className="btn sm" onClick={() => setPending({ type: 'move', items: [{ kind: 'note', id: cur.id }] })}>Move</button>
          <button className="btn sm" onClick={() => updateNote(cur.id, { pinned: !cur.pinned })}><Pin size={13} /> {cur.pinned ? 'Unpin' : 'Pin note'}</button>
          <button className="btn sm danger" onClick={() => setPending({ type: 'delete', items: [{ kind: 'note', id: cur.id }] })}>Delete</button>
        </>)}
        {!onNote && folderId && folders.find((f) => f.id === folderId) && (<>
          <button className="btn sm" onClick={() => setPending({ type: 'move', items: [{ kind: 'folder', id: folderId }] })}>Move</button>
          <button className="btn sm danger" onClick={() => setPending({ type: 'delete', items: [{ kind: 'folder', id: folderId }] })}>Delete</button>
          <button className="btn sm" onClick={() => setNameModal('folder-settings')}>Folder settings</button>
        </>)}
        {!onNote && !folderId && <button className="btn sm" onClick={() => setNameModal('board')}>Board settings</button>}
        {!onNote && (
          <button className={`btn sm${selectMode ? ' primary' : ''}`} aria-pressed={selectMode} onClick={() => { setSelectMode((s) => !s); setSelected(new Set()); }}><CheckSquare size={13} /> Select items</button>
        )}
        {pinnedCount > 0 && <button className={`btn sm${pinnedOpen ? ' primary' : ''}`} aria-pressed={pinnedOpen} onClick={() => setPinnedOpen((o) => !o)}>Pinned ({pinnedCount})</button>}
      </div>,
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board, folders, notes, folderIdEff, folderId, noteId, note, editor, pinnedCount, pinnedOpen, selectMode, boardId]);

  if (boards === undefined || folders === undefined || notes === undefined) return null;
  if (!board) return <div className="empty"><div><h2>Board not found</h2><Link className="btn" to={base}>Back to book</Link></div></div>;

  const mode: 'grid' | 'list' = folder ? folder.displayMode : rootMode;
  const setMode = (m: 'grid' | 'list') => {
    if (folder) updateFolder(folder.id, { displayMode: m });
    else { setRootMode(m); try { localStorage.setItem(modeKey, m); } catch { /* ignore */ } }
  };

  let main: React.ReactNode;
  if (noteId) {
    main = note
      ? <NotePage key={note.id} note={note} onEditor={setEditor} />
      : <div className="empty"><div><h2>Note not found</h2><p className="muted">It may have been deleted or moved.</p><Link className="btn" to={`${base}/board/${boardId}`}>Back to {board.name}</Link></div></div>;
  } else if (folderId && !folder) {
    main = <div className="empty"><div><h2>Folder not found</h2><Link className="btn" to={`${base}/board/${boardId}`}>Back to {board.name}</Link></div></div>;
  } else {
    main = (
      <ItemsPage board={board} folder={folder} folders={folders} notes={notes} mode={mode} setMode={setMode} actions={actions}
        onNewNote={() => addNote()} onNewFolder={addFolder} onTemplate={(t) => addNote(t)}
        selectMode={selectMode} selected={selected}
        toggleSelected={(id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; })}
        bulk={(type) => setPending({ type, items: [...selected].map((id) => ({ kind: notes.some((n) => n.id === id) ? 'note' as const : 'folder' as const, id })) })}
        clearSelection={() => { setSelectMode(false); setSelected(new Set()); }} />
    );
  }

  const pendingLabel = pending && (pending.items.length > 1 ? `${pending.items.length} items` : pending.items[0].kind === 'note' ? 'this note' : 'this folder and everything in it');

  return (
    <div className="pl-layout">
      <div className="pl-main">{main}</div>
      {pinnedOpen && pinnedCount > 0 && <PinnedNotesPanel bookId={book.id} onClose={() => setPinnedOpen(false)} />}

      {pending?.type === 'move' && boards && allFolders && (
        <MoveModal items={pending.items} boards={boards} folders={allFolders} onMove={doMove} onClose={() => setPending(null)} />
      )}
      {pending?.type === 'delete' && (
        <Confirm title="Delete" danger confirmLabel="Delete" message={<>Move {pendingLabel} to the trash?</>} onConfirm={doDelete} onCancel={() => setPending(null)} />
      )}
      {confirmBoard && (
        <Confirm title="Delete board" danger confirmLabel="Delete board" message={<>Move the board “{board.name}” and all its notes to the trash?</>}
          onCancel={() => setConfirmBoard(false)} onConfirm={async () => { setConfirmBoard(false); await trashBoard(board.id); nav(base); }} />
      )}
      {nameModal === 'board' && (
        <NameModal title="Board settings" value={board.name} onClose={() => setNameModal(null)} onSave={(v) => { updateBoard(board.id, { name: v }); setNameModal(null); }} />
      )}
      {nameModal === 'folder-settings' && folder && (
        <FolderSettings folder={folder} onClose={() => setNameModal(null)} />
      )}
      {nameModal && typeof nameModal === 'object' && (() => {
        const it = nameModal;
        const cur = it.kind === 'note' ? notes.find((n) => n.id === it.id)?.title : folders.find((f) => f.id === it.id)?.name;
        return (
          <NameModal title={`Rename ${it.kind}`} value={cur ?? ''} onClose={() => setNameModal(null)}
            onSave={(v) => { (it.kind === 'note' ? updateNote(it.id, { title: v }) : updateFolder(it.id, { name: v })); setNameModal(null); }} />
        );
      })()}
    </div>
  );
}

function FolderSettings({ folder, onClose }: { folder: Folder; onClose: () => void }) {
  const [mode, setMode] = useState(folder.displayMode);
  return (
    <NameModal title="Folder settings" value={folder.name} onClose={onClose}
      onSave={(v) => { updateFolder(folder.id, { name: v, displayMode: mode }); onClose(); }}>
      {() => (
        <div className="field"><label htmlFor="pl-mode">Display mode</label>
          <select id="pl-mode" className="input" value={mode} onChange={(e) => setMode(e.target.value as 'grid' | 'list')}>
            <option value="grid">Grid</option><option value="list">List</option>
          </select></div>
      )}
    </NameModal>
  );
}
