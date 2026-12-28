import { useEffect, useRef, useState } from 'react';
import { Modal, Dropdown } from '../ui';
import { Plus, FilePlus, FolderPlus, LayoutTemplate, ChevronRight } from 'lucide-react';
import { NOTE_TEMPLATES } from '../data/templates';
import type { Board, Folder, Note, NoteTemplate } from '../data/types';

export type ItemRef = { kind: 'note' | 'folder'; id: string };

/** Debounced saver that flushes pending work on unmount. */
export function useAutosave(ms: number) {
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<(() => void) | null>(null);
  const flush = () => {
    window.clearTimeout(timer.current);
    const fn = pending.current;
    pending.current = null;
    fn?.();
  };
  const schedule = (fn: () => void) => {
    pending.current = fn;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, ms);
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);
  return { schedule, flush };
}

export function fmtDate(t: number) {
  return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Menu contents for the "Add +" dropdown. */
export function AddMenu({ close, onNote, onFolder, onTemplate, onRenameBoard, onDeleteBoard }: {
  close: () => void; onNote: () => void; onFolder: () => void; onTemplate: (t: NoteTemplate) => void; onRenameBoard?: () => void; onDeleteBoard?: () => void;
}) {
  const [tpl, setTpl] = useState(false);
  return (
    <div style={{ minWidth: 220 }}>
      <button className="menu-item" onClick={() => { close(); onNote(); }}><FilePlus size={14} /> New note</button>
      <button className="menu-item" onClick={() => { close(); onFolder(); }}><FolderPlus size={14} /> New folder</button>
      <div className="menu-sep" />
      <button className="menu-item" onClick={() => setTpl((v) => !v)} aria-expanded={tpl}>
        <LayoutTemplate size={14} /> From template <ChevronRight size={14} style={{ marginLeft: 'auto', transform: tpl ? 'rotate(90deg)' : undefined }} />
      </button>
      {tpl && NOTE_TEMPLATES.map((t) => (
        <button key={t.id} className="menu-item" style={{ paddingLeft: 30 }} title={t.description} onClick={() => { close(); onTemplate(t); }}>{t.name}</button>
      ))}
      {(onRenameBoard || onDeleteBoard) && <div className="menu-sep" />}
      {onRenameBoard && <button className="menu-item" onClick={() => { close(); onRenameBoard(); }}>Rename board</button>}
      {onDeleteBoard && <button className="menu-item danger" onClick={() => { close(); onDeleteBoard(); }}>Delete board</button>}
    </div>
  );
}

export function AddButton(props: Omit<Parameters<typeof AddMenu>[0], 'close'> & { className?: string; align?: 'left' | 'right' }) {
  const { className = 'btn sm pill-dark', align = 'right', ...rest } = props;
  return (
    <Dropdown align={align} trigger={(open) => <button className={className} onClick={open}><Plus size={14} /> Add</button>}>
      {(close) => <AddMenu close={close} {...rest} />}
    </Dropdown>
  );
}

export interface ItemActions {
  open: (i: ItemRef) => void;
  rename: (i: ItemRef) => void;
  duplicate: (id: string) => void;
  move: (items: ItemRef[]) => void;
  remove: (items: ItemRef[]) => void;
  togglePin: (n: Note) => void;
}

/** "…" row menu for a note or folder. */
export function ItemMenu({ item, note, actions, className = 'icon-btn' }: { item: ItemRef; note?: Note; actions: ItemActions; className?: string }) {
  return (
    <Dropdown align="right" trigger={(open) => (
      <button className={className} title="More actions" aria-label="More actions" onClick={(e) => { e.stopPropagation(); e.preventDefault(); open(); }}>…</button>
    )}>
      {(close) => (
        <div style={{ minWidth: 160 }} onClick={(e) => e.stopPropagation()}>
          <button className="menu-item" onClick={() => { close(); actions.rename(item); }}>Rename</button>
          {note && <button className="menu-item" onClick={() => { close(); actions.duplicate(note.id); }}>Duplicate</button>}
          <button className="menu-item" onClick={() => { close(); actions.move([item]); }}>Move…</button>
          {note && <button className="menu-item" onClick={() => { close(); actions.togglePin(note); }}>{note.pinned ? 'Unpin' : 'Pin'}</button>}
          <div className="menu-sep" />
          <button className="menu-item danger" onClick={() => { close(); actions.remove([item]); }}>Delete</button>
        </div>
      )}
    </Dropdown>
  );
}

/** Modal to pick a destination board/folder. */
export function MoveModal({ items, boards, folders, onMove, onClose }: {
  items: ItemRef[]; boards: Board[]; folders: Folder[]; onMove: (boardId: string, folderId: string | null) => void; onClose: () => void;
}) {
  // Exclude moved folders and their descendants as destinations.
  const blocked = new Set<string>();
  const collect = (id: string) => { blocked.add(id); folders.filter((f) => f.parentId === id).forEach((f) => collect(f.id)); };
  items.filter((i) => i.kind === 'folder').forEach((i) => collect(i.id));
  const rows: { key: string; label: string; depth: number; boardId: string; folderId: string | null }[] = [];
  const walk = (boardId: string, parentId: string | null, depth: number) => {
    folders.filter((f) => f.boardId === boardId && f.parentId === parentId && !blocked.has(f.id)).sort((a, b) => a.order - b.order).forEach((f) => {
      rows.push({ key: f.id, label: f.name, depth, boardId, folderId: f.id });
      walk(boardId, f.id, depth + 1);
    });
  };
  [...boards].sort((a, b) => a.order - b.order).forEach((b) => {
    rows.push({ key: 'b' + b.id, label: b.name + ' (board root)', depth: 0, boardId: b.id, folderId: null });
    walk(b.id, null, 1);
  });
  const [sel, setSel] = useState<string | null>(null);
  const chosen = rows.find((r) => r.key === sel);
  return (
    <Modal title={`Move ${items.length > 1 ? items.length + ' items' : items[0].kind}`} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={!chosen} onClick={() => chosen && onMove(chosen.boardId, chosen.folderId)}>Move here</button>
    </>}>
      <div className="pl-move-list" role="listbox" aria-label="Destination">
        {rows.map((r) => (
          <button key={r.key} role="option" aria-selected={sel === r.key} className={`pl-move-row${sel === r.key ? ' sel' : ''}`} style={{ paddingLeft: 10 + r.depth * 18 }}
            onClick={() => setSel(r.key)} onDoubleClick={() => onMove(r.boardId, r.folderId)}>{r.label}</button>
        ))}
      </div>
    </Modal>
  );
}

/** Small modal with a single text field (and optional extras). */
export function NameModal({ title, value, onSave, onClose, children }: { title: string; value: string; onSave: (v: string) => void; onClose: () => void; children?: (v: string) => React.ReactNode }) {
  const [v, setV] = useState(value);
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" onClick={() => onSave(v.trim() || value)}>Save</button>
    </>}>
      <div className="field"><label htmlFor="pl-name">Name</label>
        <input id="pl-name" className="input" autoFocus value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSave(v.trim() || value)} /></div>
      {children?.(v)}
    </Modal>
  );
}

/** Auto-focused rename input: Enter commits, Escape/blur cancels or commits. */
export function RenameInput({ value, onCommit, onDone }: { value: string; onCommit: (v: string) => void; onDone: () => void }) {
  const [v, setV] = useState(value);
  const done = useRef(false);
  const finish = (save: boolean) => { if (done.current) return; done.current = true; if (save && v.trim() && v !== value) onCommit(v.trim()); onDone(); };
  return <input className="pl-rename" autoFocus value={v} onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
    onChange={(e) => setV(e.target.value)} onBlur={() => finish(true)}
    onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); }} />;
}
