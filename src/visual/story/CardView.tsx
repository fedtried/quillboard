import { Link } from 'react-router-dom';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FileText, BookOpen } from 'lucide-react';
import type { Chapter } from '../../data/types';
import type { StoryCard } from '../../data/visualTypes';
import { displayName, noteHref, type NoteRef } from '../useBookNotes';
import Avatar from './Avatar';

export interface Lookups { notes: Map<string, NoteRef>; chapters: Map<string, Chapter> }

interface BodyProps { card: StoryCard; laneColor: string; lookups: Lookups; dimmed?: boolean; overlay?: boolean }

/** Presentational card body (also used inside the DragOverlay). */
export function CardBody({ card, laneColor, lookups, dimmed, overlay }: BodyProps) {
  const note = card.noteId ? lookups.notes.get(card.noteId) : undefined;
  const chapter = card.chapterId ? lookups.chapters.get(card.chapterId) : undefined;
  const chars = card.characterIds ?? [];
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <div className={`st-card${dimmed ? ' dim' : ''}${overlay ? ' overlay' : ''}`} style={{ borderLeftColor: card.color || laneColor }}>
      <div className="st-card-title">{card.title.trim() || <span className="faint">Untitled card</span>}</div>
      {card.text.trim() && <div className="st-card-text">{card.text}</div>}
      {(card.noteId || card.chapterId) && (
        <div className="st-chips">
          {card.noteId && (note
            ? <Link className="st-chip" to={noteHref(card.bookId, note.note)} onClick={stop} onPointerDown={stop} title="Open the linked note"><FileText size={11} /><span>{displayName(note.note)}</span></Link>
            : <span className="st-chip missing" title="This note was deleted"><FileText size={11} /><span>Note missing</span></span>)}
          {card.chapterId && (chapter
            ? <Link className="st-chip" to={`/book/${card.bookId}/chapter/${chapter.id}`} onClick={stop} onPointerDown={stop} title="Open this chapter"><BookOpen size={11} /><span>{chapter.title || 'Untitled chapter'}</span></Link>
            : <span className="st-chip missing" title="This chapter was deleted"><BookOpen size={11} /><span>Chapter missing</span></span>)}
        </div>
      )}
      {chars.length > 0 && (
        <div className="st-avatars">
          {chars.slice(0, 4).map((id) => {
            const r = lookups.notes.get(id);
            return <Avatar key={id} note={r?.note} name={r ? r.name : 'Missing note'} />;
          })}
          {chars.length > 4 && <span className="st-avatar more">+{chars.length - 4}</span>}
        </div>
      )}
    </div>
  );
}

interface Props extends BodyProps { onOpen: (id: string) => void }

export default function SortableCard({ card, laneColor, lookups, dimmed, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, data: { type: 'card' } });
  return (
    <div
      ref={setNodeRef}
      className={`st-card-wrap${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`Card: ${card.title || 'Untitled'}. Press Enter to edit, Space to pick up.`}
      onClick={() => onOpen(card.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); onOpen(card.id); return; }
        listeners?.onKeyDown?.(e);
      }}
    >
      <CardBody card={card} laneColor={laneColor} lookups={lookups} dimmed={dimmed} />
    </div>
  );
}
