import { Folder as FolderIcon, Pin, PinOff, LayoutGrid, List, FilePlus } from 'lucide-react';
import { InlineEdit } from '../ui';
import { updateBoard, updateFolder } from '../data/repo';
import { NOTE_TEMPLATES } from '../data/templates';
import { createFantasyStarterKit } from '../data/starterKit';
import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Wand2 } from 'lucide-react';
import { toast } from '../ui';
import type { Board, Folder, Note, NoteTemplate } from '../data/types';
import { AddButton, ItemMenu, fmtDate, type ItemActions, type ItemRef } from './shared';

interface Props {
  board: Board;
  folder: Folder | null;
  folders: Folder[];
  notes: Note[];
  mode: 'grid' | 'list';
  setMode: (m: 'grid' | 'list') => void;
  actions: ItemActions;
  onNewNote: () => void;
  onNewFolder: () => void;
  onTemplate: (t: NoteTemplate) => void;
  selectMode: boolean;
  selected: Set<string>;
  toggleSelected: (id: string) => void;
  bulk: (kind: 'move' | 'delete') => void;
  clearSelection: () => void;
}

export default function ItemsPage(p: Props) {
  const parentId = p.folder ? p.folder.id : null;
  const subs = p.folders.filter((f) => f.parentId === parentId).sort((a, b) => a.order - b.order);
  const notes = p.notes.filter((n) => n.folderId === parentId).sort((a, b) => a.order - b.order);
  const countOf = (fid: string) => p.notes.filter((n) => n.folderId === fid).length + p.folders.filter((f) => f.parentId === fid).length;
  const name = p.folder ? p.folder.name : p.board.name;
  const empty = subs.length === 0 && notes.length === 0;

  const Check = ({ id }: { id: string }) => p.selectMode ? (
    <input type="checkbox" className="pl-check" checked={p.selected.has(id)} onClick={(e) => e.stopPropagation()} onChange={() => p.toggleSelected(id)} aria-label="Select item" />
  ) : null;

  const click = (i: ItemRef) => p.selectMode ? p.toggleSelected(i.id) : p.actions.open(i);
  const keyOpen = (i: ItemRef) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(i); } };

  const folderCard = (f: Folder) => (
    <div key={f.id} className={`card pl-card pl-folder-card${p.selected.has(f.id) ? ' selected' : ''}`} tabIndex={0} role="link" onClick={() => click({ kind: 'folder', id: f.id })} onKeyDown={keyOpen({ kind: 'folder', id: f.id })}>
      <Check id={f.id} />
      <FolderIcon size={22} className="pl-folder-ic" />
      <div className="pl-card-body"><div className="pl-card-title">{f.name}</div><div className="faint" style={{ fontSize: 12 }}>{countOf(f.id)} item{countOf(f.id) === 1 ? '' : 's'}</div></div>
      {!p.selectMode && <div className="pl-card-tools"><ItemMenu item={{ kind: 'folder', id: f.id }} actions={p.actions} /></div>}
    </div>
  );

  const noteCard = (n: Note) => (
    <div key={n.id} className={`card pl-card pl-note-card${n.imageDataUrl ? ' has-img' : ''}${p.selected.has(n.id) ? ' selected' : ''}`} tabIndex={0} role="link" onClick={() => click({ kind: 'note', id: n.id })} onKeyDown={keyOpen({ kind: 'note', id: n.id })}>
      <Check id={n.id} />
      {n.imageDataUrl && <img className={p.mode === 'grid' ? 'pl-thumb' : 'pl-avatar'} src={n.imageDataUrl} alt="" />}
      <div className="pl-card-body">
        <div className="pl-card-title">{n.title || 'Untitled note'}{n.pinned && <Pin size={12} style={{ marginLeft: 6 }} aria-label="Pinned" />}</div>
        {n.description && <div className="pl-card-desc">{n.description}</div>}
      </div>
      {p.mode === 'list' && <div className="faint pl-date">{fmtDate(n.updatedAt)}</div>}
      {!p.selectMode && (
        <div className="pl-card-tools">
          <button className="icon-btn" title={n.pinned ? 'Unpin note' : 'Pin note'} aria-label={n.pinned ? 'Unpin note' : 'Pin note'} onClick={(e) => { e.stopPropagation(); p.actions.togglePin(n); }}>{n.pinned ? <PinOff size={14} /> : <Pin size={14} />}</button>
          <ItemMenu item={{ kind: 'note', id: n.id }} note={n} actions={p.actions} />
        </div>
      )}
    </div>
  );

  return (
    <div className="pl-page">
      <div className="pl-page-head">
        <InlineEdit className="pl-h1" value={name} placeholder="Untitled"
          onChange={(v) => { const nv = v.trim() || name; p.folder ? updateFolder(p.folder.id, { name: nv }) : updateBoard(p.board.id, { name: nv }); }} />
        <AddButton className="btn sm primary" onNote={p.onNewNote} onFolder={p.onNewFolder} onTemplate={p.onTemplate} />
      </div>

      {empty ? (
        <div className="empty" style={{ minHeight: 300 }}>
          <div>
            <h2>{p.folder ? 'This folder is empty' : 'Nothing on this board yet'}</h2>
            <p className="muted">Capture characters, places, plot threads and research.</p>
            <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn primary" onClick={p.onNewNote}><FilePlus size={14} /> Create your first note</button>
              {!p.folder && <StarterKitButton />}
            </div>
            <div className="pl-tpl-row">
              {NOTE_TEMPLATES.map((t) => <button key={t.id} className="btn sm" title={t.description} onClick={() => p.onTemplate(t)}>{t.name}</button>)}
            </div>
          </div>
        </div>
      ) : (
        <div className={p.mode === 'grid' ? 'pl-grid' : 'pl-list'}>
          {subs.map(folderCard)}
          {notes.map(noteCard)}
        </div>
      )}

      {p.selectMode && (
        <div className="pl-bulk card" role="toolbar" aria-label="Bulk actions">
          <span>{p.selected.size} selected</span>
          <button className="btn sm" disabled={!p.selected.size} onClick={() => p.bulk('move')}>Move</button>
          <button className="btn sm danger" disabled={!p.selected.size} onClick={() => p.bulk('delete')}>Delete</button>
          <button className="btn sm ghost" onClick={p.clearSelection}>Done</button>
        </div>
      )}

      <div className="pl-mode card" role="group" aria-label="Display mode">
        <span className="muted" style={{ fontSize: 12 }}>Display mode:</span>
        <button className={`btn sm ghost${p.mode === 'grid' ? ' on' : ''}`} aria-pressed={p.mode === 'grid'} title="Grid" onClick={() => p.setMode('grid')}><LayoutGrid size={14} /> Grid</button>
        <button className={`btn sm ghost${p.mode === 'list' ? ' on' : ''}`} aria-pressed={p.mode === 'list'} title="List" onClick={() => p.setMode('list')}><List size={14} /> List</button>
      </div>
    </div>
  );
}

/** Builds the six-board fantasy planning kit (Characters, World, Magic, Plot, Scenes, Research) with seed notes. */
function StarterKitButton() {
  const { bookId = '' } = useParams();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn" disabled={busy} title="Create Characters, World, Magic, Plot, Scenes and Research boards with folders and template notes" onClick={async () => {
      setBusy(true);
      try {
        const r = await createFantasyStarterKit(bookId);
        toast('Fantasy planning kit created');
        nav(`/book/${bookId}/board/${r.charactersBoardId}`);
      } catch (e) { toast(e instanceof Error ? e.message : 'Could not create kit'); }
      finally { setBusy(false); }
    }}><Wand2 size={14} /> {busy ? 'Setting up…' : 'Set up fantasy planning kit'}</button>
  );
}
