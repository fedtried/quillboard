import { useState } from 'react';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Dropdown } from '../../ui';
import type { StoryCard, StoryColumn } from '../../data/visualTypes';
import SortableCard, { type Lookups } from './CardView';
import { LANE_COLORS } from './templates';

interface Props {
  column: StoryColumn;
  cardIds: string[];
  cardById: Map<string, StoryCard>;
  lookups: Lookups;
  matches: (c: StoryCard) => boolean;
  onOpen: (id: string) => void;
  onAdd: (columnId: string) => void;
  onRename: (columnId: string, name: string) => void;
  onColor: (columnId: string, color: string) => void;
  onDelete: (column: StoryColumn) => void;
}

export default function Lane({ column, cardIds, cardById, lookups, matches, onOpen, onAdd, onRename, onColor, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: `col:${column.id}`, data: { type: 'column' } });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: `lane:${column.id}`, data: { type: 'lane' } });
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(column.name);

  const startRename = () => { setDraft(column.name); setRenaming(true); };
  const commit = () => {
    setRenaming(false);
    const v = draft.trim();
    if (v && v !== column.name) onRename(column.id, v);
  };

  return (
    <section
      ref={setNodeRef}
      data-lane-id={column.id}
      className={`st-lane${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={`Lane ${column.name}`}
    >
      <header className="st-lane-head" style={{ background: column.color }} {...listeners}>
        <button ref={setActivatorNodeRef} className="st-grip" {...attributes} aria-label={`Drag lane ${column.name} to reorder`} title="Drag to reorder (Space, then arrow keys)"><GripVertical size={14} /></button>
        {renaming
          ? <input className="st-lane-input" autoFocus value={draft} aria-label="Lane name" onChange={(e) => setDraft(e.target.value)} onBlur={commit} onFocus={(e) => e.currentTarget.select()}
              onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setRenaming(false); }} />
          : <button className="st-lane-name" onClick={startRename} title="Click to rename">{column.name}</button>}
        <span className="st-count" aria-label={`${cardIds.length} cards`}>{cardIds.length}</span>
        <Dropdown align="right" trigger={(open) => <button className="st-head-btn" onClick={open} aria-label={`Lane menu for ${column.name}`} title="Lane menu"><MoreHorizontal size={16} /></button>}>
          {(close) => (
            <>
              <button className="menu-item" onClick={() => { close(); startRename(); }}><Pencil size={14} /> Rename</button>
              <button className="menu-item" onClick={() => { close(); onAdd(column.id); }}><Plus size={14} /> Add card</button>
              <div className="menu-label">Colour</div>
              <div className="st-swatches" style={{ padding: '4px 10px 8px' }}>
                {LANE_COLORS.map((c) => (
                  <button key={c} className={`st-swatch${c === column.color ? ' on' : ''}`} style={{ background: c }} aria-label={`Colour ${c}`} title={c} onClick={() => { onColor(column.id, c); close(); }} />
                ))}
              </div>
              <div className="menu-sep" />
              <button className="menu-item danger" onClick={() => { close(); onDelete(column); }}><Trash2 size={14} /> Delete lane</button>
            </>
          )}
        </Dropdown>
      </header>
      <div ref={setDropRef} className={`st-lane-body${isOver ? ' over' : ''}`}>
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cardIds.map((id) => {
            const card = cardById.get(id);
            return card ? <SortableCard key={id} card={card} laneColor={column.color} lookups={lookups} dimmed={!matches(card)} onOpen={onOpen} /> : null;
          })}
        </SortableContext>
        {cardIds.length === 0 && <div className="st-lane-empty">Drop cards here</div>}
      </div>
      <button className="st-add" onClick={() => onAdd(column.id)}><Plus size={14} /> Add card</button>
    </section>
  );
}
