import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Images, Plus } from 'lucide-react';
import { db } from '../../data/db';
import type { MoodBoard, MoodItem } from '../../data/visualTypes';
import { imagesFromTransfer } from '../../ui/imageUtils';
import { Confirm, toast } from '../../ui';
import { useVisualShell } from '../VisualNav';
import { useBookNotes } from '../useBookNotes';
import BoardCanvas from './BoardCanvas';
import BoardList from './BoardList';
import Gallery from './Gallery';
import NewBoardModal from './NewBoardModal';
import PaletteBar from './PaletteBar';
import Toolbar, { type MoodView } from './Toolbar';
import { usePalette } from './palette';
import {
  addColour, addImages, addNote, createBoard, deleteBoard, duplicateBoard, duplicateItem, freeSpot,
  isTyping, modalOpen, renameBoard, touchBoard, type Origin,
} from './actions';
import './moods.css';

type Dialog = { type: 'new' } | { type: 'rename'; board: MoodBoard } | { type: 'delete'; board: MoodBoard } | null;
const NO_ITEMS: MoodItem[] = [];

export default function MoodBoards() {
  const { bookId = '', moodId } = useParams();
  const nav = useNavigate();
  const boards = useLiveQuery(() => db.moodBoards.where('bookId').equals(bookId).toArray(), [bookId]);
  const rawItems = useLiveQuery(() => (moodId ? db.moodItems.where('boardId').equals(moodId).toArray() : Promise.resolve(NO_ITEMS)), [moodId]);
  const notes = useBookNotes(bookId);
  const board = boards?.find((b) => b.id === moodId);
  const items = useMemo(() => (rawItems ?? NO_ITEMS).filter((i) => i.boardId === moodId), [rawItems, moodId]);

  const [view, setViewState] = useState<MoodView>('canvas');
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Latest values for stable callbacks.
  const itemsRef = useRef(items); itemsRef.current = items;
  const boardId = board?.id;
  const boardIdRef = useRef(boardId); boardIdRef.current = boardId;
  const viewRef = useRef(view); viewRef.current = view;
  const bookRef = useRef(bookId); bookRef.current = bookId;

  useEffect(() => {
    setSel(null); setEditing(null);
    let v: MoodView = 'canvas';
    try { if (moodId && localStorage.getItem(`qb-mood-view-${moodId}`) === 'gallery') v = 'gallery'; } catch { /* storage unavailable */ }
    setViewState(v);
  }, [moodId]);

  const setView = useCallback((v: MoodView) => {
    setViewState(v);
    try { if (boardIdRef.current) localStorage.setItem(`qb-mood-view-${boardIdRef.current}`, v); } catch { /* ignore */ }
  }, []);

  const spot = useCallback((): Origin => freeSpot(itemsRef.current, viewRef.current === 'canvas' ? scrollRef.current : null), []);

  const addFiles = useCallback(async (files: File[], at?: Origin) => {
    const bid = boardIdRef.current;
    if (!bid || !files.length) return;
    try {
      const n = await addImages(bookRef.current, bid, files, itemsRef.current, at ?? spot());
      toast(n ? `Added ${n} image${n === 1 ? '' : 's'}` : 'Could not read those images');
    } catch { toast('Could not add images'); }
  }, [spot]);

  const patchItem = useCallback(async (id: string, patch: Partial<MoodItem>) => {
    await db.moodItems.update(id, patch);
    if (boardIdRef.current) await touchBoard(boardIdRef.current);
  }, []);
  const removeItem = useCallback(async (id: string) => {
    setSel((s) => (s === id ? null : s)); setEditing((s) => (s === id ? null : s));
    await db.moodItems.delete(id);
    if (boardIdRef.current) await touchBoard(boardIdRef.current);
  }, []);
  const dupItem = useCallback(async (id: string) => {
    const it = itemsRef.current.find((i) => i.id === id);
    if (it) setSel(await duplicateItem(it, itemsRef.current));
  }, []);
  const newNote = useCallback(async () => {
    const bid = boardIdRef.current; if (!bid) return;
    if (viewRef.current !== 'canvas') setView('canvas');
    const id = await addNote(bookRef.current, bid, itemsRef.current, spot());
    setSel(id); setEditing(id);
  }, [spot, setView]);
  const newColour = useCallback(async (hex: string) => {
    const bid = boardIdRef.current; if (!bid) return;
    if (viewRef.current !== 'canvas') setView('canvas');
    setSel(await addColour(bookRef.current, bid, itemsRef.current, spot(), hex));
  }, [spot, setView]);
  const fit = useCallback(() => {
    const its = itemsRef.current;
    const el = scrollRef.current; if (!el) return;
    if (!its.length) { el.scrollTo({ left: 0, top: 0, behavior: 'smooth' }); return; }
    el.scrollTo({ left: Math.max(0, Math.min(...its.map((i) => i.x)) - 40), top: Math.max(0, Math.min(...its.map((i) => i.y)) - 40), behavior: 'smooth' });
  }, []);
  const openFiles = useCallback(() => fileRef.current?.click(), []);

  // Paste images anywhere on the page.
  useEffect(() => {
    if (!boardId) return;
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target) || modalOpen()) return;
      const files = imagesFromTransfer(e.clipboardData);
      if (!files.length) return;
      e.preventDefault();
      void addFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [boardId, addFiles]);

  const sorted = useMemo(() => [...(boards ?? [])].sort((a, b) => a.createdAt - b.createdAt), [boards]);
  const sidebar = useMemo(() => (
    <BoardList
      bookId={bookId} boards={sorted} activeId={moodId}
      onNew={() => setDialog({ type: 'new' })}
      onRename={(b) => setDialog({ type: 'rename', board: b })}
      onDuplicate={async (b) => { const id = await duplicateBoard(b.id); if (id) nav(`/book/${bookId}/visual/moods/${id}`); }}
      onDelete={(b) => setDialog({ type: 'delete', board: b })}
    />
  ), [bookId, sorted, moodId, nav]);
  const topbar = useMemo(() => (boardId
    ? <Toolbar view={view} onView={setView} onImages={openFiles} onNote={newNote} onColour={newColour} onFit={fit} />
    : null), [boardId, view, setView, openFiles, newNote, newColour, fit]);
  useVisualShell('moods', { title: board?.name ?? 'Mood boards', extraSidebar: sidebar, topbarRight: topbar });

  const palette = usePalette(items);

  const doNew = async (name: string) => { setDialog(null); nav(`/book/${bookId}/visual/moods/${await createBoard(bookId, name)}`); };
  const dialogs = (
    <>
      {dialog?.type === 'new' && <NewBoardModal title="New mood board" confirmLabel="Create" quick onSubmit={doNew} onClose={() => setDialog(null)} />}
      {dialog?.type === 'rename' && <NewBoardModal title="Rename board" confirmLabel="Rename" initial={dialog.board.name} onSubmit={(n) => { void renameBoard(dialog.board.id, n); setDialog(null); }} onClose={() => setDialog(null)} />}
      {dialog?.type === 'delete' && <Confirm title="Delete board" danger confirmLabel="Delete" message={`Delete "${dialog.board.name}" and all of its pictures, colours and notes? This cannot be undone.`}
        onCancel={() => setDialog(null)} onConfirm={() => { const id = dialog.board.id; void deleteBoard(id); setDialog(null); if (id === moodId) nav(`/book/${bookId}/visual/moods`); }} />}
    </>
  );

  if (boards === undefined) return null;
  if (!board) {
    if (!moodId && sorted.length > 0) {
      const latest = [...sorted].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      return <Navigate replace to={`/book/${bookId}/visual/moods/${latest.id}`} />;
    }
    return (
      <div className="mood-root">
        <div className="empty"><div>
          <Images size={40} />
          <h2>Mood boards</h2>
          <p>Collect pictures, colours and little notes to see the feel of a character, a place or a scene.</p>
          <button className="btn primary" onClick={() => setDialog({ type: 'new' })}><Plus size={15} /> New board</button>
        </div></div>
        {dialogs}
      </div>
    );
  }

  return (
    <div className="mood-root">
      <PaletteBar colors={palette} onAdd={newColour} />
      {view === 'canvas' ? (
        <div className="mood-scroll" ref={scrollRef}>
          <BoardCanvas
            key={board.id} bookId={bookId} items={items} notes={notes}
            selectedId={sel} editingId={editing} onSelect={setSel} onEditing={setEditing}
            onPatch={patchItem} onDelete={removeItem} onDuplicate={dupItem} onDropFiles={addFiles}
          />
        </div>
      ) : (
        <Gallery items={items} onCaption={(id, caption) => void patchItem(id, { caption })} />
      )}
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; void addFiles(f); }} />
      {dialogs}
    </div>
  );
}
