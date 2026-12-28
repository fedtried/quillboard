import '@xyflow/react/dist/style.css';
import './web.css';
import {
  Background, BackgroundVariant, ConnectionMode, Controls, MarkerType, ReactFlow, ReactFlowProvider, applyNodeChanges, useReactFlow,
  type Connection, type Node,
  type NodeChange,
} from '@xyflow/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { LayoutGrid, UserPlus, Users, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import { useBook } from '../../shell/BookContext';
import { RELATION_STYLES, type Relation, type RelationKind, type WebNode as WebNodeRow } from '../../data/visualTypes';
import { Confirm, toast } from '../../ui';
import { useVisualShell } from '../VisualNav';
import { looksLikeCharacter, noteHref, useBookNotes, type NoteRef } from '../useBookNotes';
import AddPeopleModal from './AddPeopleModal';
import EdgeEditor from './EdgeEditor';
import Legend from './Legend';
import WebEdge, { type RelationEdge } from './WebEdge';
import WebNode, { type PersonNode } from './WebNode';
import { circleLayout, ringColor, roleOf } from './layout';

const nodeTypes = { person: WebNode };
const edgeTypes = { relation: WebEdge };
const EMPTY_ROWS: WebNodeRow[] = [];
const EMPTY_RELS: Relation[] = [];
const EMPTY_NOTES: NoteRef[] = [];
const DIRECTIONAL: RelationKind[] = ['owes', 'mentor', 'secret', 'enemy'];

const readTheme = (): 'dark' | 'light' => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function WebCanvas() {
  const bookId = useBook().book.id;
  const navigate = useNavigate();
  const rf = useReactFlow();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(readTheme);
  const [nodes, setNodes] = useState<PersonNode[]>([]);

  useEffect(() => {
    const mo = new MutationObserver(() => setTheme(readTheme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);

  // ----- data -----
  const rawNotes = useBookNotes(bookId);
  // useBookNotes returns a fresh [] on every render while loading; keep a stable reference so memos don't churn.
  const notesRef = useRef<NoteRef[]>(EMPTY_NOTES);
  if (rawNotes.length || notesRef.current.length) notesRef.current = rawNotes;
  const notes = notesRef.current;

  const rowsQ = useLiveQuery(() => db.webNodes.where('bookId').equals(bookId).toArray(), [bookId]);
  const relsQ = useLiveQuery(() => db.relations.where('bookId').equals(bookId).toArray(), [bookId]);
  const loaded = rowsQ !== undefined;
  const rows = rowsQ ?? EMPTY_ROWS;
  const relations = relsQ ?? EMPTY_RELS;

  const noteMap = useMemo(() => new Map(notes.map((r) => [r.note.id, r])), [notes]);
  const placedRows = useMemo(() => rows.filter((r) => noteMap.has(r.noteId)), [rows, noteMap]);
  const placedIds = useMemo(() => new Set(placedRows.map((r) => r.noteId)), [placedRows]);
  const rowIdsAll = useMemo(() => new Set(rows.map((r) => r.noteId)), [rows]);

  const openNote = useCallback((noteId: string) => {
    const r = noteMap.get(noteId);
    if (r) navigate(noteHref(bookId, r.note));
  }, [noteMap, navigate, bookId]);

  const baseNodes = useMemo<PersonNode[]>(() => placedRows.map((row) => {
    const r = noteMap.get(row.noteId)!;
    return {
      id: row.id,
      type: 'person',
      position: { x: row.x, y: row.y },
      data: { noteId: row.noteId, name: r.name, role: roleOf(r.note), image: r.note.imageDataUrl, color: ringColor(r.note, r.board), onOpen: openNote },
    };
  }), [placedRows, noteMap, openNote]);

  // Local node state so dragging is smooth; Dexie is only written on drag stop.
  useEffect(() => {
    setNodes((prev) => {
      const pm = new Map(prev.map((n) => [n.id, n]));
      return baseNodes.map((b) => {
        const p = pm.get(b.id);
        return p ? { ...b, selected: p.selected, measured: p.measured, dragging: p.dragging, position: p.dragging ? p.position : b.position } : b;
      });
    });
  }, [baseNodes]);

  const onNodesChange = useCallback((changes: NodeChange<PersonNode>[]) => {
    setNodes((ns) => applyNodeChanges(changes.filter((c) => c.type !== 'remove'), ns));
  }, []);

  const onNodeDragStop = useCallback((_: unknown, _node: Node, dragged: Node[]) => {
    const moved = dragged.length ? dragged : [_node];
    void db.webNodes.bulkUpdate(moved.map((n) => ({ key: n.id, changes: { x: n.position.x, y: n.position.y } })));
  }, []);

  const edges = useMemo<RelationEdge[]>(() => {
    const visible = relations.filter((r) => placedIds.has(r.fromId) && placedIds.has(r.toId));
    const groups = new Map<string, Relation[]>();
    for (const r of visible) {
      const key = [r.fromId, r.toId].sort().join('|');
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const out: RelationEdge[] = [];
    for (const g of groups.values()) {
      g.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
      g.forEach((r, i) => {
        const style = RELATION_STYLES[r.kind] ?? RELATION_STYLES.other;
        const sign = r.fromId < r.toId ? 1 : -1;
        out.push({
          id: r.id,
          type: 'relation',
          source: `${bookId}:${r.fromId}`,
          target: `${bookId}:${r.toId}`,
          selected: r.id === selectedEdgeId,
          markerEnd: DIRECTIONAL.includes(r.kind) ? { type: MarkerType.ArrowClosed, color: style.color, width: 18, height: 18 } : undefined,
          data: { kind: r.kind, label: r.label, offset: (i - (g.length - 1) / 2) * 24 * sign, onSelect: setSelectedEdgeId },
        });
      });
    }
    return out;
  }, [relations, placedIds, bookId, selectedEdgeId]);

  const selectedRel = useMemo(
    () => relations.find((r) => r.id === selectedEdgeId && placedIds.has(r.fromId) && placedIds.has(r.toId)) ?? null,
    [relations, selectedEdgeId, placedIds],
  );
  const kindsInUse = useMemo(() => {
    const s = new Set<RelationKind>();
    edges.forEach((e) => e.data && s.add(e.data.kind));
    return (Object.keys(RELATION_STYLES) as RelationKind[]).filter((k) => s.has(k));
  }, [edges]);

  // ----- actions -----
  const viewCentre = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return { x: 0, y: 0 };
    const b = el.getBoundingClientRect();
    return rf.screenToFlowPosition({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
  }, [rf]);

  const fitSoon = useCallback(() => { setTimeout(() => { void rf.fitView({ padding: 0.3, maxZoom: 1, duration: 300 }); }, 120); }, [rf]);

  const latest = useRef({ notes, rowIdsAll, placedRows });
  latest.current = { notes, rowIdsAll, placedRows };

  const addPeople = useCallback(async (ids: string[]) => {
    const fresh = ids.filter((id) => !latest.current.rowIdsAll.has(id));
    if (!fresh.length) return;
    const pts = circleLayout(fresh.length, viewCentre());
    await db.webNodes.bulkPut(fresh.map((noteId, i) => ({ id: `${bookId}:${noteId}`, bookId, noteId, x: pts[i].x, y: pts[i].y })));
    fitSoon();
  }, [bookId, viewCentre, fitSoon]);

  const addAllCharacters = useCallback(() => {
    const ids = latest.current.notes.filter((r) => looksLikeCharacter(r)).map((r) => r.note.id);
    if (!ids.filter((id) => !latest.current.rowIdsAll.has(id)).length) { toast('All characters are already on the web'); return; }
    void addPeople(ids);
  }, [addPeople]);

  const tidy = useCallback(async () => {
    const rs = latest.current.placedRows;
    if (!rs.length) return;
    const cx = rs.reduce((s, r) => s + r.x, 0) / rs.length;
    const cy = rs.reduce((s, r) => s + r.y, 0) / rs.length;
    const nm = new Map(latest.current.notes.map((r) => [r.note.id, r]));
    const ordered = [...rs].sort((a, b) => Number(looksLikeCharacter(nm.get(b.noteId)!)) - Number(looksLikeCharacter(nm.get(a.noteId)!)) || (nm.get(a.noteId)?.name ?? '').localeCompare(nm.get(b.noteId)?.name ?? ''));
    const pts = circleLayout(ordered.length, { x: cx + 60, y: cy + 45 }, 200);
    await db.webNodes.bulkPut(ordered.map((r, i) => ({ ...r, x: pts[i].x, y: pts[i].y })));
    fitSoon();
  }, [fitSoon]);

  const onConnect = useCallback(async (c: Connection) => {
    const prefix = `${bookId}:`;
    if (!c.source || !c.target || c.source === c.target) return;
    const fromId = c.source.slice(prefix.length);
    const toId = c.target.slice(prefix.length);
    if (fromId === toId) return;
    const dup = (await db.relations.where('bookId').equals(bookId).toArray()).find((r) => r.fromId === fromId && r.toId === toId && r.kind === 'ally');
    if (dup) { toast('They are already connected as allies - change its kind instead'); setSelectedEdgeId(dup.id); return; }
    const rel: Relation = { id: newId(), bookId, fromId, toId, kind: 'ally', label: '', createdAt: now() };
    await db.relations.add(rel);
    setSelectedEdgeId(rel.id);
  }, [bookId]);

  const patchRelation = useCallback((patch: Partial<Pick<Relation, 'kind' | 'label'>>) => {
    if (selectedEdgeId) void db.relations.update(selectedEdgeId, patch);
  }, [selectedEdgeId]);

  const swapRelation = useCallback(() => {
    if (selectedRel) void db.relations.update(selectedRel.id, { fromId: selectedRel.toId, toId: selectedRel.fromId });
  }, [selectedRel]);

  const deleteRelation = useCallback(() => {
    if (!selectedEdgeId) return;
    void db.relations.delete(selectedEdgeId);
    setSelectedEdgeId(null);
    toast('Relationship removed');
  }, [selectedEdgeId]);

  const confirmRemove = useCallback(async () => {
    const noteId = removeId;
    setRemoveId(null);
    if (!noteId) return;
    await db.transaction('rw', db.webNodes, db.relations, async () => {
      await db.webNodes.delete(`${bookId}:${noteId}`);
      await db.relations.where('bookId').equals(bookId).filter((r) => r.fromId === noteId || r.toId === noteId).delete();
    });
  }, [removeId, bookId]);

  // Delete / Backspace removes the selected relationship (not while typing).
  useEffect(() => {
    if (!selectedEdgeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      deleteRelation();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedEdgeId, deleteRelation]);

  // Fit once when the first nodes arrive.
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && nodes.length) {
      fitted.current = true;
      setTimeout(() => { void rf.fitView({ padding: 0.3, maxZoom: 1 }); }, 80);
    }
  }, [nodes.length, rf]);

  // ----- shell -----
  const openAdd = useCallback(() => setAddOpen(true), []);
  const hasNodes = placedRows.length > 0;
  const topbarRight = useMemo(() => (
    <>
      <button className="btn sm" onClick={openAdd} title="Add people to the web"><UserPlus size={14} /> Add people</button>
      <button className="btn sm" onClick={addAllCharacters} title="Place every character note on the web"><Users size={14} /> Add all characters</button>
      <button className="btn sm" onClick={() => void tidy()} disabled={!hasNodes} title="Arrange everyone in a circle"><LayoutGrid size={14} /> Tidy</button>
    </>
  ), [openAdd, addAllCharacters, tidy, hasNodes]);

  const placedList = useMemo(() => placedRows.map((r) => noteMap.get(r.noteId)).filter((r): r is NoteRef => !!r), [placedRows, noteMap]);
  const extraSidebar = useMemo(() => (
    <div className="web-side">
      <div className="section-head"><span>On the web</span><span className="grow" /><button className="link" onClick={openAdd} title="Add people to the web">Add people</button></div>
      {placedList.length === 0 && <div className="tree-empty" style={{ paddingLeft: 16 }}>Nobody yet</div>}
      {placedList.map((r) => (
        <div key={r.note.id} className="web-side-item">
          <span className="label">{r.name}</span>
          <button className="icon-btn" onClick={() => setRemoveId(r.note.id)} title={`Remove ${r.name} from the web`} aria-label={`Remove ${r.name} from the web`}><X size={14} /></button>
        </div>
      ))}
    </div>
  ), [placedList, openAdd]);

  useVisualShell('web', { title: 'Relationship web', extraSidebar, topbarRight });

  const removeName = removeId ? noteMap.get(removeId)?.name ?? 'this person' : '';
  const fromName = selectedRel ? noteMap.get(selectedRel.fromId)?.name ?? '?' : '';
  const toName = selectedRel ? noteMap.get(selectedRel.toId)?.name ?? '?' : '';

  return (
    <div className="web-wrap" ref={wrapRef}>
      {loaded && !hasNodes ? (
        <div className="empty">
          <div className="web-empty">
            <h2>Add your characters</h2>
            <p>Drag from one person to another to draw how they're connected.</p>
            <div className="web-empty-actions">
              <button className="btn primary" onClick={openAdd} title="Choose people to place on the web"><UserPlus size={15} /> Add your characters</button>
              <button className="btn" onClick={addAllCharacters} title="Place every character note on the web"><Users size={15} /> Add all characters</button>
            </div>
          </div>
        </div>
      ) : (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStop={onNodeDragStop}
          onConnect={(c) => void onConnect(c)}
          onEdgeClick={(_, e) => setSelectedEdgeId(e.id)}
          onNodeClick={() => setSelectedEdgeId(null)}
          onPaneClick={() => setSelectedEdgeId(null)}
          connectionMode={ConnectionMode.Loose}
          deleteKeyCode={null}
          snapToGrid={false}
          zoomOnDoubleClick={false}
          minZoom={0.2}
          maxZoom={2}
          colorMode={theme}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
          <Controls showInteractive={false} />
        </ReactFlow>
      )}
      {selectedRel && (
        <EdgeEditor key={selectedRel.id} relation={selectedRel} fromName={fromName} toName={toName} onChange={patchRelation} onSwap={swapRelation} onDelete={deleteRelation} onClose={() => setSelectedEdgeId(null)} />
      )}
      {hasNodes && <Legend kinds={kindsInUse} />}
      {addOpen && <AddPeopleModal notes={notes} placed={rowIdsAll} onAdd={(ids) => void addPeople(ids)} onClose={() => setAddOpen(false)} />}
      {removeId && (
        <Confirm
          title="Remove from the web?"
          message={`${removeName} and all of their relationships will be removed from the web. The note itself is not deleted.`}
          confirmLabel="Remove"
          danger
          onConfirm={() => void confirmRemove()}
          onCancel={() => setRemoveId(null)}
        />
      )}
    </div>
  );
}

export default function RelationshipWeb() {
  return (
    <ReactFlowProvider>
      <WebCanvas />
    </ReactFlowProvider>
  );
}
