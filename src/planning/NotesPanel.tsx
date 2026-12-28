import { useMemo, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChevronRight, ExternalLink, Pin, PinOff, X } from 'lucide-react';
import { db } from '../data/db';
import { boardIcon } from '../data/boardIcons';
import { updateNote } from '../data/repo';
import { docToText } from '../data/text';
import type { Attribute, Note } from '../data/types';
import './planning.css';

/** Clicking around the notes shouldn't take the cursor out of the chapter. */
const keepCursor = (e: MouseEvent) => e.preventDefault();
const filled = (list: Attribute[]) => list.filter((a) => a.value.trim());
const titleOf = (n: Note) => n.title || 'Untitled note';

function noteText(n: Note) {
  const attrs = [...n.attributes, ...n.groups.flatMap((g) => g.attributes)];
  return [n.description, ...attrs.map((a) => a.value), ...n.qa.map((q) => q.answer), docToText(n.content)].join(' ').toLowerCase();
}

function PinButton({ note }: { note: Note }) {
  const label = `${note.pinned ? 'Unpin' : 'Pin'} ${titleOf(note)}`;
  return (
    <button className={`icon-btn np-pin${note.pinned ? ' on' : ''}`} title={note.pinned ? 'Unpin' : 'Pin'} aria-label={label} onMouseDown={keepCursor} onClick={() => { void updateNote(note.id, { pinned: !note.pinned }); }}>
      {note.pinned ? <PinOff size={14} /> : <Pin size={14} />}
    </button>
  );
}

function NoteRow({ note, sub, onOpen }: { note: Note; sub?: string; onOpen: () => void }) {
  return (
    <div className="np-row">
      <button className="np-open" onMouseDown={keepCursor} onClick={onOpen}>
        {note.imageDataUrl && <img className="np-face" src={note.imageDataUrl} alt="" />}
        <span className="np-text">
          <span className="np-name">{titleOf(note)}</span>
          {(sub || note.description) && <span className="np-sub">{sub || note.description}</span>}
        </span>
      </button>
      <PinButton note={note} />
    </div>
  );
}

function Fields({ list }: { list: Attribute[] }) {
  return <dl className="np-fields">{list.map((a) => <div key={a.id}><dt>{a.key || 'Note'}</dt><dd>{a.value}</dd></div>)}</dl>;
}

/** One note to read beside the chapter. Only the parts that have been filled in are shown. */
function NoteReader({ note }: { note: Note }) {
  const top = filled(note.attributes).filter((a) => a.value.trim() !== note.title.trim());
  const groups = note.groups.map((g) => ({ ...g, attributes: filled(g.attributes) })).filter((g) => g.attributes.length);
  const answers = note.qa.filter((q) => q.answer.trim());
  const body = docToText(note.content).trim();
  const empty = !note.description && !top.length && !groups.length && !answers.length && !body;
  return (
    <div className="np-note">
      {note.imageDataUrl && <img className="np-image" src={note.imageDataUrl} alt="" />}
      <h3>{titleOf(note)}</h3>
      {note.description && <p className="np-body muted">{note.description}</p>}
      {top.length > 0 && <Fields list={top} />}
      {groups.map((g) => <section key={g.id}><h4>{g.name}</h4><Fields list={g.attributes} /></section>)}
      {answers.length > 0 && <section><h4>Questions</h4><dl className="np-fields">{answers.map((q) => <div key={q.id}><dt>{q.question}</dt><dd>{q.answer}</dd></div>)}</dl></section>}
      {body && <section><h4>Notes</h4><p className="np-body">{body}</p></section>}
      {empty && <p className="muted small">Nothing filled in yet. Open it in Planning to add something.</p>}
    </div>
  );
}

/** Browse, read and pin any planning note without leaving the chapter. */
export default function NotesPanel({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const data = useLiveQuery(async () => {
    const boards = await db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).sortBy('order');
    const ids = boards.map((b) => b.id);
    const [notes, folders] = await Promise.all([
      db.notes.where('boardId').anyOf(ids).filter((n) => !n.trashedAt).toArray(),
      db.folders.where('boardId').anyOf(ids).toArray(),
    ]);
    const folderById = new Map(folders.map((f) => [f.id, f]));
    // A note inside a trashed folder is in the trash too, however deep it sits.
    const binned = (id: string | null): boolean => {
      for (let f = id ? folderById.get(id) : undefined; f; f = f.parentId ? folderById.get(f.parentId) : undefined) if (f.trashedAt) return true;
      return false;
    };
    return { boards, folderById, notes: notes.filter((n) => !binned(n.folderId)).sort((a, b) => a.order - b.order) };
  }, [bookId]);

  const needle = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!needle || !data) return [];
    const byName = data.notes.filter((n) => titleOf(n).toLowerCase().includes(needle));
    return [...byName, ...data.notes.filter((n) => !byName.includes(n) && noteText(n).includes(needle))];
  }, [needle, data]);

  if (!data) return null;
  const { boards, notes, folderById } = data;
  const open = notes.find((n) => n.id === openId);
  const pinned = notes.filter((n) => n.pinned).sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
  const place = (n: Note) => [boards.find((b) => b.id === n.boardId)?.name, n.folderId && folderById.get(n.folderId)?.name].filter(Boolean).join(' › ');

  return (
    <div className="panel np">
      <div className="panel-head">
        {open
          ? <button className="btn sm ghost" onMouseDown={keepCursor} onClick={() => setOpenId(null)}><ArrowLeft size={14} /> All notes</button>
          : <span>Notes</span>}
        <span className="np-tools">
          {open && <PinButton note={open} />}
          {open && <Link className="icon-btn" to={`/book/${bookId}/board/${open.boardId}/note/${open.id}`} title="Edit in Planning" aria-label="Edit in Planning"><ExternalLink size={14} /></Link>}
          <button className="icon-btn" onClick={onClose} title="Close notes" aria-label="Close notes"><X size={16} /></button>
        </span>
      </div>
      <div className="panel-body" key={open?.id ?? 'list'}>
        {open ? <NoteReader note={open} /> : (
          <>
            <input className="input" type="search" placeholder="Search your notes…" aria-label="Search your notes" value={q} onChange={(e) => setQ(e.target.value)} />
            {needle ? (
              <div className="np-section">
                {matches.map((n) => <NoteRow key={n.id} note={n} sub={place(n)} onOpen={() => setOpenId(n.id)} />)}
                {!matches.length && <p className="muted small">No notes match.</p>}
              </div>
            ) : (
              <>
                <div className="np-section">
                  <h4>Pinned</h4>
                  {pinned.map((n) => <NoteRow key={n.id} note={n} onOpen={() => setOpenId(n.id)} />)}
                  {!pinned.length && <p className="muted small">Pin a note below to keep it at the top.</p>}
                </div>
                {boards.map((b) => {
                  const list = notes.filter((n) => n.boardId === b.id);
                  if (!list.length) return null;
                  const Icon = boardIcon(b.name);
                  const isOpen = toggled[b.id] ?? /character|cast|people/i.test(b.name);
                  return (
                    <div className="np-section" key={b.id}>
                      <button className="np-board" aria-expanded={isOpen} onMouseDown={keepCursor} onClick={() => setToggled((t) => ({ ...t, [b.id]: !isOpen }))}>
                        <ChevronRight size={14} className="np-chev" /><Icon size={15} /><span>{b.name}</span><span className="muted small">{list.length}</span>
                      </button>
                      {isOpen && list.map((n) => <NoteRow key={n.id} note={n} sub={n.description || (n.folderId ? folderById.get(n.folderId)?.name : undefined)} onOpen={() => setOpenId(n.id)} />)}
                    </div>
                  );
                })}
                {!notes.length && <p className="muted small">Notes you make in Planning will show up here.</p>}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
