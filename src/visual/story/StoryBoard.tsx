import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, closestCenter, pointerWithin, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus, Search, LayoutTemplate, Download, Rows3, Rows2, KanbanSquare } from 'lucide-react';
import { db } from '../../data/db';
import { Confirm, toast } from '../../ui';
import { useBook } from '../../shell/BookContext';
import { useVisualShell } from '../VisualNav';
import { useBookNotes } from '../useBookNotes';
import type { StoryCard, StoryColumn } from '../../data/visualTypes';
import Lane from './Lane';
import { CardBody, type Lookups } from './CardView';
import CardEditor from './CardEditor';
import SetupLanes, { TemplateChooser } from './SetupLanes';
import ImportFromNote from './ImportFromNote';
import TimelineStrip from './TimelineStrip';
import Avatar from './Avatar';
import { addCard, addLanes, deleteLane, importPlan, type PlanLane } from './storyOps';
import './story.css';

type CardMap = Record<string, string[]>;
type Density = 'compact' | 'comfortable';

const readDensity = (): Density => {
  try { return localStorage.getItem('qb-story-density') === 'compact' ? 'compact' : 'comfortable'; } catch { return 'comfortable'; }
};

const findContainer = (map: CardMap, id: string): string | undefined =>
  id.startsWith('lane:') ? id.slice(5) : Object.keys(map).find((k) => map[k].includes(id));

/** Columns only collide with columns; cards with cards and lane drop zones (so empty lanes work). */
const collision: CollisionDetection = (args) => {
  const type = args.active.data.current?.type;
  if (type === 'column') return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.data.current?.type === 'column') });
  const containers = args.droppableContainers.filter((c) => c.data.current?.type === 'card' || c.data.current?.type === 'lane');
  const hits = pointerWithin({ ...args, droppableContainers: containers });
  if (hits.length) return [hits.find((h) => !String(h.id).startsWith('lane:')) ?? hits[0]];
  return closestCorners({ ...args, droppableContainers: containers });
};

export default function StoryBoard() {
  const { book } = useBook();
  const bookId = book.id;
  const columnsQ = useLiveQuery(() => db.storyColumns.where('bookId').equals(bookId).sortBy('order'), [bookId]);
  const cardsQ = useLiveQuery(() => db.storyCards.where('bookId').equals(bookId).sortBy('order'), [bookId]);
  const chaptersQ = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]);
  const notes = useBookNotes(bookId);
  const columns = useMemo(() => columnsQ ?? [], [columnsQ]);
  const cards = useMemo(() => cardsQ ?? [], [cardsQ]);
  const chapters = useMemo(() => (chaptersQ ?? []).slice().sort((a, b) => a.order - b.order), [chaptersQ]);

  const [query, setQuery] = useState('');
  const [density, setDensity] = useState<Density>(readDensity);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [laneToDelete, setLaneToDelete] = useState<StoryColumn | null>(null);
  const [dragMap, setDragMap] = useState<CardMap | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [activeColId, setActiveColId] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const baseMap = useMemo<CardMap>(() => {
    const m: CardMap = {};
    for (const c of columns) m[c.id] = [];
    for (const c of cards) m[c.columnId]?.push(c.id);
    return m;
  }, [columns, cards]);
  const view = dragMap ?? baseMap;
  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const lookups = useMemo<Lookups>(() => ({ notes: new Map(notes.map((r) => [r.note.id, r])), chapters: new Map(chapters.map((c) => [c.id, c])) }), [notes, chapters]);
  const counts = useMemo(() => Object.fromEntries(Object.entries(baseMap).map(([k, v]) => [k, v.length])), [baseMap]);

  const q = query.trim().toLowerCase();
  const matches = useCallback((c: StoryCard) => !q || `${c.title}\n${c.text}`.toLowerCase().includes(q), [q]);

  const scrollToLane = useCallback((id: string) => {
    boardRef.current?.querySelector(`[data-lane-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, []);

  // ---- mutations ----
  const createLanes = async (names: string[]) => {
    const made = await addLanes(bookId, names);
    setShowSetup(false);
    toast(`Added ${made.length} lane${made.length === 1 ? '' : 's'}`);
  };
  const newLane = async () => {
    const [col] = await addLanes(bookId, [`Lane ${columns.length + 1}`]);
    window.setTimeout(() => scrollToLane(col.id), 80);
  };
  const newCard = async (columnId: string) => {
    const card = await addCard(bookId, columnId);
    setEditingId(card.id);
  };
  const renameLane = (id: string, name: string) => { void db.storyColumns.update(id, { name }); };
  const recolorLane = (id: string, color: string) => { void db.storyColumns.update(id, { color }); };
  const doImport = async (noteId: string, plan: PlanLane[]) => {
    await importPlan(bookId, noteId, plan);
    setShowImport(false);
    toast('Imported from note');
  };
  const setDensityPersist = (d: Density) => {
    setDensity(d);
    try { localStorage.setItem('qb-story-density', d); } catch { /* storage unavailable */ }
  };

  // ---- drag and drop ----
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragStart = (e: DragStartEvent) => {
    if (e.active.data.current?.type === 'column') { setActiveColId(String(e.active.id)); return; }
    setActiveCardId(String(e.active.id));
    setDragMap(Object.fromEntries(Object.entries(baseMap).map(([k, v]) => [k, [...v]])));
  };
  const onDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over || active.data.current?.type !== 'card') return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const translated = active.rect.current.translated;
    setDragMap((prev) => {
      if (!prev) return prev;
      const from = findContainer(prev, activeId);
      const to = findContainer(prev, overId);
      if (!from || !to || from === to) return prev;
      const target = prev[to];
      let index = target.length;
      if (!overId.startsWith('lane:')) {
        const below = !!translated && translated.top > over.rect.top + over.rect.height / 2;
        index = target.indexOf(overId) + (below ? 1 : 0);
      }
      return { ...prev, [from]: prev[from].filter((i) => i !== activeId), [to]: [...target.slice(0, index), activeId, ...target.slice(index)] };
    });
  };
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (active.data.current?.type === 'column') {
      setActiveColId(null);
      if (!over || active.id === over.id) return;
      const ids = columns.map((c) => `col:${c.id}`);
      const from = ids.indexOf(String(active.id));
      const to = ids.indexOf(String(over.id));
      if (from < 0 || to < 0) return;
      const next = arrayMove(columns, from, to);
      void db.transaction('rw', db.storyColumns, async () => {
        for (let i = 0; i < next.length; i++) if (next[i].order !== i) await db.storyColumns.update(next[i].id, { order: i });
      });
      return;
    }
    const activeId = String(active.id);
    setActiveCardId(null);
    let map = dragMap;
    if (!map) return;
    if (over) {
      const overId = String(over.id);
      const from = findContainer(map, activeId);
      const to = findContainer(map, overId);
      if (from && to && from === to) {
        const items = map[from];
        const oldI = items.indexOf(activeId);
        const newI = overId.startsWith('lane:') ? items.length - 1 : items.indexOf(overId);
        if (oldI >= 0 && newI >= 0 && oldI !== newI) map = { ...map, [from]: arrayMove(items, oldI, newI) };
      }
    }
    const final = map;
    const updates: { id: string; columnId: string; order: number }[] = [];
    for (const [colId, ids] of Object.entries(final)) {
      ids.forEach((id, i) => {
        const c = cardById.get(id);
        if (c && (c.columnId !== colId || c.order !== i)) updates.push({ id, columnId: colId, order: i });
      });
    }
    if (!updates.length) { setDragMap(null); return; }
    setDragMap(final);
    db.transaction('rw', db.storyCards, async () => {
      for (const u of updates) await db.storyCards.update(u.id, { columnId: u.columnId, order: u.order });
    }).finally(() => window.setTimeout(() => setDragMap(null), 60));
  };
  const onDragCancel = () => { setActiveCardId(null); setActiveColId(null); setDragMap(null); };

  // ---- shell: sidebar + topbar ----
  const characterCounts = useMemo(() => {
    const n = new Map<string, number>();
    for (const c of cards) for (const id of c.characterIds ?? []) n.set(id, (n.get(id) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [cards]);

  const extraSidebar = useMemo(() => (
    <div className="st-side">
      <div className="section-head">Lanes</div>
      {columns.length === 0 && <div className="st-side-empty">No lanes yet</div>}
      {columns.map((c) => (
        <button key={c.id} className="board-chip" onClick={() => scrollToLane(c.id)}>
          <span className="st-dot" style={{ background: c.color }} /><span className="label">{c.name}</span>
          <span className="st-side-count">{counts[c.id] ?? 0}</span>
        </button>
      ))}
      {characterCounts.length > 0 && <>
        <div className="section-head">Characters in scenes</div>
        {characterCounts.map(([id, n]) => {
          const r = lookups.notes.get(id);
          return (
            <div key={id} className="board-chip st-char">
              <Avatar note={r?.note} name={r ? r.name : 'Missing note'} size={20} /><span className="label">{r ? r.name : 'Note missing'}</span>
              <span className="st-side-count" title={`${n} card${n === 1 ? '' : 's'}`}>{n}</span>
            </div>
          );
        })}
      </>}
    </div>
  ), [columns, counts, characterCounts, lookups, scrollToLane]);

  const topbarRight = useMemo(() => (
    <div className="row st-toolbar">
      <label className="st-search"><Search size={14} /><input aria-label="Search cards" placeholder="Search cards" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <button className="btn sm" onClick={() => setDensityPersist(density === 'compact' ? 'comfortable' : 'compact')} title={density === 'compact' ? 'Switch to comfortable cards' : 'Switch to compact cards'} aria-label="Toggle card density">
        {density === 'compact' ? <Rows2 size={14} /> : <Rows3 size={14} />}{density === 'compact' ? 'Compact' : 'Comfortable'}
      </button>
      <button className="btn sm" onClick={() => setShowImport(true)}><Download size={14} /> Import from note</button>
      <button className="btn sm" onClick={() => setShowSetup(true)}><LayoutTemplate size={14} /> Set up lanes</button>
      <button className="btn sm primary" onClick={() => { void newLane(); }}><Plus size={14} /> Add lane</button>
    </div>
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [query, density, columns.length]);

  useVisualShell('story', { title: 'Story board', extraSidebar, topbarRight });

  // Close the editor if its card disappears.
  const editing = editingId ? cardById.get(editingId) : undefined;
  useEffect(() => { if (editingId && columnsQ && cardsQ && !cardById.has(editingId)) setEditingId(null); }, [editingId, cardById, columnsQ, cardsQ]);

  const activeCard = activeCardId ? cardById.get(activeCardId) : undefined;
  const activeCardColor = activeCard ? columns.find((c) => c.id === activeCard.columnId)?.color ?? '#64748b' : '#64748b';

  const loaded = columnsQ !== undefined;
  return (
    <div className="st-root" data-density={density}>
      {loaded && columns.length === 0 ? (
        <div className="st-start">
          <KanbanSquare size={36} className="muted" />
          <h2>Lay out your story</h2>
          <p className="muted">Pick lanes for your plot, then add cards for scenes and beats and move them around.</p>
          <TemplateChooser onPick={(names) => { void createLanes(names); }} />
          <button className="btn" onClick={() => setShowImport(true)}><Download size={14} /> Import from a plot note</button>
        </div>
      ) : (
        <>
          <TimelineStrip columns={columns} counts={counts} onPick={scrollToLane} />
          <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={onDragCancel}>
            <div className="st-board" ref={boardRef}>
              <SortableContext items={columns.map((c) => `col:${c.id}`)} strategy={horizontalListSortingStrategy}>
                {columns.map((c) => (
                  <Lane key={c.id} column={c} cardIds={view[c.id] ?? []} cardById={cardById} lookups={lookups} matches={matches}
                    onOpen={setEditingId} onAdd={(id) => { void newCard(id); }} onRename={renameLane} onColor={recolorLane} onDelete={setLaneToDelete} />
                ))}
              </SortableContext>
              <button className="st-add-lane" onClick={() => { void newLane(); }}><Plus size={16} /> Add lane</button>
            </div>
            <DragOverlay dropAnimation={null}>
              {activeCard && !activeColId ? <CardBody card={activeCard} laneColor={activeCardColor} lookups={lookups} overlay /> : null}
            </DragOverlay>
          </DndContext>
        </>
      )}

      {editing && <CardEditor key={editing.id} card={editing} columns={columns} notes={notes} chapters={chapters} onClose={() => setEditingId(null)} />}
      {showSetup && <SetupLanes hasLanes={columns.length > 0} onPick={(names) => { void createLanes(names); }} onClose={() => setShowSetup(false)} />}
      {showImport && <ImportFromNote notes={notes} onImport={(id, plan) => { void doImport(id, plan); }} onClose={() => setShowImport(false)} />}
      {laneToDelete && (
        <Confirm title="Delete lane" danger confirmLabel="Delete lane"
          message={`Delete "${laneToDelete.name}" and its ${counts[laneToDelete.id] ?? 0} card(s)? This cannot be undone.`}
          onCancel={() => setLaneToDelete(null)}
          onConfirm={() => { const id = laneToDelete.id; setLaneToDelete(null); void deleteLane(id); }} />
      )}
    </div>
  );
}
