import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronDown, ChevronRight, GripVertical, MoreHorizontal, Plus } from 'lucide-react';
import { db } from '../data/db';
import { today } from '../data/ids';
import {
  BACK_KINDS, BODY_KINDS, CHAPTER_KIND_LABELS, FRONT_KINDS,
  addChapter, duplicateChapter, reorderChapters, trashChapter, updateChapter,
} from '../data/repo';
import type { Chapter, ChapterKind, Matter } from '../data/types';
import { Confirm, Dropdown } from '../ui';
import './manuscript.css';

const SECTIONS: { matter: Matter; label: string; kinds: ChapterKind[] }[] = [
  { matter: 'front', label: 'Front matter', kinds: FRONT_KINDS },
  { matter: 'body', label: 'Body', kinds: BODY_KINDS },
  { matter: 'back', label: 'Back matter', kinds: BACK_KINDS },
];
const MATTER_LABEL: Record<Matter, string> = { front: 'Front matter', body: 'Body', back: 'Back matter' };

interface RowProps {
  chapter: Chapter;
  num?: number;
  active: boolean;
  renaming: boolean;
  onOpen: () => void;
  onMenu: (x: number, y: number) => void;
  onRenameDone: (title: string | null) => void;
}

function Row({ chapter, num, active, renaming, onOpen, onMenu, onRenameDone }: RowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: chapter.id });
  const [val, setVal] = useState(chapter.title);
  useEffect(() => { if (renaming) setVal(chapter.title); }, [renaming, chapter.title]);
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`tree-item${active ? ' active' : ''}`}
      tabIndex={0}
      aria-current={active ? 'page' : undefined}
      onClick={() => !renaming && onOpen()}
      onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === 'Enter') onOpen(); }}
      onContextMenu={(e) => { e.preventDefault(); onMenu(e.clientX, e.clientY); }}
    >
      <button className="handle" title="Drag to reorder" aria-label={`Drag ${chapter.title}`} onClick={(e) => e.stopPropagation()} {...attributes} {...listeners}>
        <GripVertical size={14} />
      </button>
      <span className="num">{num ?? ''}</span>
      {renaming ? (
        <input
          className="rename-input"
          autoFocus
          value={val}
          aria-label="Chapter title"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => onRenameDone(val.trim() || null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRenameDone(val.trim() || null);
            if (e.key === 'Escape') onRenameDone(null);
          }}
        />
      ) : (
        <span className="label">{chapter.title || 'Untitled'}</span>
      )}
      <button
        className="row-actions"
        title="Chapter options"
        aria-label={`Options for ${chapter.title}`}
        onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); onMenu(r.left, r.bottom + 4); }}
      >
        <MoreHorizontal size={15} />
      </button>
    </div>
  );
}

function DropZone({ matter, children }: { matter: Matter; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `section:${matter}` });
  return <div ref={setNodeRef} className={`ms-drop${isOver ? ' over' : ''}`}>{children}</div>;
}

export default function ManuscriptSidebar({ bookId, chapterId, dailyGoal }: { bookId: string; chapterId: string; dailyGoal: number }) {
  const nav = useNavigate();
  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]);
  const day = useLiveQuery(() => db.writingDays.get(`${bookId}:${today()}`), [bookId]);
  const [collapsed, setCollapsed] = useState<Record<Matter, boolean>>({ front: false, body: false, back: false });
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Chapter | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const grouped = useMemo(() => {
    const g: Record<Matter, Chapter[]> = { front: [], body: [], back: [] };
    for (const c of chapters ?? []) g[c.matter].push(c);
    for (const k of Object.keys(g) as Matter[]) g[k].sort((a, b) => a.order - b.order);
    return g;
  }, [chapters]);

  const numbers = useMemo(() => {
    const m = new Map<string, number>();
    let n = 0;
    for (const c of grouped.body) if (c.kind === 'chapter') m.set(c.id, ++n);
    return m;
  }, [grouped]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', close);
    return () => { window.removeEventListener('mousedown', close); window.removeEventListener('keydown', onKey); window.removeEventListener('blur', close); };
  }, [menu]);

  const total = (chapters ?? []).reduce((s, c) => s + c.wordCount, 0);
  const todayWords = Math.max(0, day?.words ?? 0);

  const findMatter = (id: string): Matter | null => {
    for (const s of SECTIONS) if (grouped[s.matter].some((c) => c.id === id)) return s.matter;
    return null;
  };

  const onDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;
    const src = findMatter(activeId);
    if (!src) return;
    let dst: Matter | null;
    let overIdx: number;
    if (overId.startsWith('section:')) {
      dst = overId.slice(8) as Matter;
      overIdx = grouped[dst].length;
    } else {
      dst = findMatter(overId);
      if (!dst) return;
      overIdx = grouped[dst].findIndex((c) => c.id === overId);
    }
    const srcIds = grouped[src].map((c) => c.id);
    if (src === dst) {
      const from = srcIds.indexOf(activeId);
      const to = overId.startsWith('section:') ? srcIds.length - 1 : overIdx;
      await reorderChapters(bookId, src, arrayMove(srcIds, from, to));
    } else {
      const dstIds = grouped[dst].map((c) => c.id);
      dstIds.splice(overIdx, 0, activeId);
      await reorderChapters(bookId, dst, dstIds);
      await reorderChapters(bookId, src, srcIds.filter((i) => i !== activeId));
    }
  };

  const moveTo = async (c: Chapter, matter: Matter) => {
    const dstIds = grouped[matter].map((x) => x.id);
    await reorderChapters(bookId, matter, [...dstIds, c.id]);
    await reorderChapters(bookId, c.matter, grouped[c.matter].map((x) => x.id).filter((i) => i !== c.id));
  };

  const doDelete = async () => {
    if (!deleting) return;
    const c = deleting;
    setDeleting(null);
    await trashChapter(c.id);
    if (c.id === chapterId) {
      const next = (chapters ?? []).find((x) => x.id !== c.id);
      nav(next ? `/book/${bookId}/chapter/${next.id}` : `/book/${bookId}`);
    }
  };

  const menuChapter = menu ? (chapters ?? []).find((c) => c.id === menu.id) : undefined;

  return (
    <>
      <div className="sidebar-head">
        <span>Manuscript</span>
        <Dropdown align="right" trigger={(open) => <button className="btn sm pill-dark" onClick={open} title="Add a chapter or section"><Plus size={14} /> Add</button>}>
          {(close) => (
            <div className="ms-sidebar-menu" style={{ color: 'var(--fg)' }}>
              {SECTIONS.map((s) => (
                <div key={s.matter}>
                  <div className="menu-label">{s.label}</div>
                  {s.kinds.map((k) => (
                    <button key={`${s.matter}-${k}`} className="menu-item" onClick={async () => {
                      close();
                      const ch = await addChapter(bookId, k, s.matter);
                      nav(`/book/${bookId}/chapter/${ch.id}`);
                    }}>{CHAPTER_KIND_LABELS[k]}</button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Dropdown>
      </div>

      <div className="sidebar-body">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          {SECTIONS.map((s) => {
            const items = grouped[s.matter];
            const isCollapsed = collapsed[s.matter];
            return (
              <div key={s.matter}>
                <div className="section-head">
                  <button className="link" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}
                    aria-expanded={!isCollapsed} title={isCollapsed ? `Expand ${s.label}` : `Collapse ${s.label}`}
                    onClick={() => setCollapsed((c) => ({ ...c, [s.matter]: !c[s.matter] }))}>
                    {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                    {s.label}
                  </button>
                  <span className="grow" />
                  <span style={{ fontSize: 11, fontWeight: 400 }}>{items.length}</span>
                </div>
                {!isCollapsed && (
                  <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                    <DropZone matter={s.matter}>
                      {items.map((c) => (
                        <Row
                          key={c.id}
                          chapter={c}
                          num={numbers.get(c.id)}
                          active={c.id === chapterId}
                          renaming={renamingId === c.id}
                          onOpen={() => nav(`/book/${bookId}/chapter/${c.id}`)}
                          onMenu={(x, y) => setMenu({ id: c.id, x, y })}
                          onRenameDone={async (t) => { setRenamingId(null); if (t && t !== c.title) await updateChapter(c.id, { title: t }); }}
                        />
                      ))}
                      {items.length === 0 && <div className="tree-empty">Drag chapters here</div>}
                    </DropZone>
                  </SortableContext>
                )}
              </div>
            );
          })}
        </DndContext>
      </div>

      <div className="sidebar-foot">
        <span>{total.toLocaleString()} words</span>
        {dailyGoal > 0 && <span>{todayWords.toLocaleString()} / {dailyGoal.toLocaleString()} today</span>}
      </div>

      {menu && menuChapter && (
        <div className="menu ms-menu-fixed" style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 280), color: 'var(--fg)' }}
          role="menu" onMouseDown={(e) => e.stopPropagation()}>
          <button className="menu-item" role="menuitem" onClick={() => { setMenu(null); setRenamingId(menuChapter.id); }}>Rename</button>
          <button className="menu-item" role="menuitem" onClick={async () => { setMenu(null); await duplicateChapter(menuChapter.id); }}>Duplicate</button>
          <div className="menu-sep" />
          {SECTIONS.filter((s) => s.matter !== menuChapter.matter).map((s) => (
            <button key={s.matter} className="menu-item" role="menuitem" onClick={async () => { setMenu(null); await moveTo(menuChapter, s.matter); }}>Move to {MATTER_LABEL[s.matter]}</button>
          ))}
          <div className="menu-sep" />
          <button className="menu-item danger" role="menuitem" onClick={() => { setMenu(null); setDeleting(menuChapter); }}>Delete</button>
        </div>
      )}
      {deleting && (
        <Confirm title="Delete chapter" danger confirmLabel="Delete" onConfirm={doDelete} onCancel={() => setDeleting(null)}
          message={<>Move <b>{deleting.title}</b> to the trash? You can restore it from the Trash later.</>} />
      )}
    </>
  );
}
