import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { createBoard } from '../data/repo';
import { boardIcon } from '../data/boardIcons';
import { DndContext, PointerSensor, useSensor, useSensors, closestCenter, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronRight, Folder as FolderIcon, StickyNote, Pin, Plus, Check } from 'lucide-react';
import { InlineEdit } from '../ui';
import { updateNote, updateFolder, updateBoard } from '../data/repo';
import type { Board, Folder, Note } from '../data/types';
import { AddButton, ItemMenu, RenameInput, type ItemActions } from './shared';

interface Props {
  board: Board;
  folders: Folder[];
  notes: Note[];
  activeFolderId: string | null;
  activeNoteId: string | null;
  actions: ItemActions;
  onNewNote: () => void;
  onNewFolder: () => void;
  onTemplate: (t: import('../data/types').NoteTemplate) => void;
  onRenameBoard: () => void;
  onDeleteBoard: () => void;
  renamingId: string | null;
  onRenamed: () => void;
}

export default function PlanningSidebar(p: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // Ensure ancestors of the active note/folder are visible.
  const forceOpen = new Set<string>();
  let cur = p.activeFolderId;
  while (cur) { forceOpen.add(cur); cur = p.folders.find((f) => f.id === cur)?.parentId ?? null; }

  const toggle = (id: string) => setCollapsed((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const sortBy = <T extends { order: number }>(a: T[]) => [...a].sort((x, y) => x.order - y.order);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const a = active.data.current as { kind: 'note' | 'folder'; parentId: string | null } | undefined;
    const o = over.data.current as typeof a;
    if (!a || !o || a.kind !== o.kind || a.parentId !== o.parentId) return;
    const sibs = a.kind === 'folder'
      ? sortBy(p.folders.filter((f) => f.parentId === a.parentId))
      : sortBy(p.notes.filter((n) => n.folderId === a.parentId));
    const ids = sibs.map((s) => s.id);
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    next.forEach((id, i) => {
      if (sibs.find((s) => s.id === id)!.order !== i) (a.kind === 'folder' ? updateFolder : updateNote)(id, { order: i });
    });
  };

  const renderLevel = (parentId: string | null, depth: number): React.ReactNode => {
    const fs = sortBy(p.folders.filter((f) => f.parentId === parentId));
    const ns = sortBy(p.notes.filter((n) => n.folderId === parentId));
    return (
      <>
        <SortableContext items={fs.map((f) => f.id)} strategy={verticalListSortingStrategy}>
          {fs.map((f) => {
            const open = forceOpen.has(f.id) || !collapsed.has(f.id);
            const hasKids = p.folders.some((x) => x.parentId === f.id) || p.notes.some((n) => n.folderId === f.id);
            return (
              <div key={f.id}>
                <Row id={f.id} kind="folder" parentId={parentId} depth={depth} active={p.activeFolderId === f.id && !p.activeNoteId}
                  onOpen={() => p.actions.open({ kind: 'folder', id: f.id })}
                  lead={<button className="pl-chev" aria-label={open ? 'Collapse folder' : 'Expand folder'} title={open ? 'Collapse' : 'Expand'} onClick={(e) => { e.stopPropagation(); toggle(f.id); }} style={{ opacity: hasKids ? 1 : .3 }}><ChevronRight size={14} style={{ transform: open ? 'rotate(90deg)' : undefined }} /></button>}
                  icon={<FolderIcon size={15} />}
                  label={p.renamingId === f.id ? <RenameInput value={f.name} onCommit={(v) => updateFolder(f.id, { name: v })} onDone={p.onRenamed} /> : f.name}
                  menu={<ItemMenu item={{ kind: 'folder', id: f.id }} actions={p.actions} className="icon-btn pl-row-menu" />} />
                {open && renderLevel(f.id, depth + 1)}
              </div>
            );
          })}
        </SortableContext>
        <SortableContext items={ns.map((n) => n.id)} strategy={verticalListSortingStrategy}>
          {ns.map((n) => (
            <Row key={n.id} id={n.id} kind="note" parentId={parentId} depth={depth} active={p.activeNoteId === n.id}
              onOpen={() => p.actions.open({ kind: 'note', id: n.id })}
              lead={<span style={{ width: 18 }} />}
              icon={<StickyNote size={15} />}
              label={p.renamingId === n.id ? <RenameInput value={n.title} onCommit={(v) => updateNote(n.id, { title: v })} onDone={p.onRenamed} /> : (n.title || 'Untitled note')}
              pin={n.pinned}
              menu={<ItemMenu item={{ kind: 'note', id: n.id }} note={n} actions={p.actions} className="icon-btn pl-row-menu" />} />
          ))}
        </SortableContext>
      </>
    );
  };

  const empty = p.folders.length === 0 && p.notes.length === 0;
  return (
    <>
      <BoardSwitcher bookId={p.board.bookId} activeId={p.board.id} />
      <div className="sidebar-head">
        <InlineEdit className="pl-board-name" value={p.board.name} placeholder="Board name" onChange={(v) => updateBoard(p.board.id, { name: v.trim() || p.board.name })} />
        <AddButton onNote={p.onNewNote} onFolder={p.onNewFolder} onTemplate={p.onTemplate} onRenameBoard={p.onRenameBoard} onDeleteBoard={p.onDeleteBoard} />
      </div>
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {empty ? <div className="tree-empty" style={{ paddingLeft: 16 }}>Nothing here yet. Use Add to create a note.</div> : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            {renderLevel(null, 0)}
          </DndContext>
        )}
      </div>
    </>
  );
}

function Row({ id, kind, parentId, depth, active, onOpen, lead, icon, label, menu, pin }: {
  id: string; kind: 'note' | 'folder'; parentId: string | null; depth: number; active: boolean; onOpen: () => void;
  lead: React.ReactNode; icon: React.ReactNode; label: React.ReactNode; menu: React.ReactNode; pin?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, data: { kind, parentId } });
  return (
    <div ref={setNodeRef} className={`tree-item pl-row${active ? ' active' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? .5 : 1, paddingLeft: 8 + depth * 16 }}
      onClick={onOpen} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(); }}
      {...attributes} {...listeners} aria-current={active ? "page" : undefined}>
      {lead}{icon}
      <span className="label">{label}</span>
      {pin && <Pin size={12} aria-label="Pinned" />}
      {menu}
    </div>
  );
}

/** All boards of the book, with distinct icons; the current one is highlighted. Replaces per-board rail icons. */
function BoardSwitcher({ bookId, activeId }: { bookId: string; activeId: string }) {
  const boards = useLiveQuery(() => db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).sortBy('order'), [bookId]) ?? [];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const nav = useNavigate();
  const create = async () => {
    const n = name.trim();
    setAdding(false); setName('');
    if (!n) return;
    const b = await createBoard(bookId, n);
    nav(`/book/${bookId}/board/${b.id}`);
  };
  return (
    <div className="board-switch">
      <div className="section-head"><span>Boards</span><span className="grow" /><button className="icon-btn board-switch-add" title="New board" aria-label="New board" onClick={() => setAdding(true)}><Plus size={14} /></button></div>
      {boards.map((b) => {
        const Icon = boardIcon(b.name);
        const active = b.id === activeId;
        return (
          <Link key={b.id} to={`/book/${bookId}/board/${b.id}`} className={`board-chip${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={15} /><span className="label">{b.name}</span>{active && <Check size={13} />}
          </Link>
        );
      })}
      {adding && (
        <input autoFocus className="board-chip-input" placeholder="Board name…" value={name} onChange={(e) => setName(e.target.value)}
          onBlur={create} onKeyDown={(e) => { if (e.key === 'Enter') create(); if (e.key === 'Escape') { setAdding(false); setName(''); } }} />
      )}
    </div>
  );
}
