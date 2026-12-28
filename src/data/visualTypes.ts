// Data model for the "Visual" tools. Every row carries bookId so backups, import and delete stay simple.
// Fields that point at planning notes / chapters hold note or chapter ids; importBackup re-keys them.
import type { ID } from './types';

// ---------- Relationship web ----------
export type RelationKind = 'family' | 'ally' | 'rival' | 'enemy' | 'romance' | 'mentor' | 'owes' | 'secret' | 'other';

export const RELATION_STYLES: Record<RelationKind, { label: string; color: string; dashed?: boolean }> = {
  family: { label: 'Family', color: '#8b5cf6' },
  ally: { label: 'Ally', color: '#16a34a' },
  rival: { label: 'Rival', color: '#d97706' },
  enemy: { label: 'Enemy', color: '#dc2626' },
  romance: { label: 'Romance', color: '#ec4899' },
  mentor: { label: 'Mentor', color: '#0ea5e9' },
  owes: { label: 'Owes / debt', color: '#64748b', dashed: true },
  secret: { label: 'Secret tie', color: '#475569', dashed: true },
  other: { label: 'Other', color: '#94a3b8' },
};

export interface Relation {
  id: ID;
  bookId: ID;
  fromId: ID; // note id
  toId: ID; // note id
  kind: RelationKind;
  label: string;
  createdAt: number;
}

/** A note placed on the web canvas. Presence of a node = the note appears on the web. */
export interface WebNode {
  id: string; // `${bookId}:${noteId}`
  bookId: ID;
  noteId: ID;
  x: number;
  y: number;
}

// ---------- Story board ----------
export interface StoryColumn {
  id: ID;
  bookId: ID;
  name: string;
  color: string; // hex
  order: number;
}

export interface StoryCard {
  id: ID;
  bookId: ID;
  columnId: ID;
  order: number;
  title: string;
  text: string;
  color?: string;
  noteId?: ID | null; // linked planning note
  chapterId?: ID | null; // linked manuscript chapter
  characterIds: ID[]; // note ids shown as avatars
  createdAt: number;
  updatedAt: number;
}

// ---------- Maps ----------
export interface MapPin {
  id: ID;
  label: string;
  noteId?: ID | null;
  x: number; // 0..1 fraction of map width
  y: number; // 0..1 fraction of map height
  icon: string; // lucide icon name, e.g. 'MapPin', 'Castle', 'Anchor'
  color: string;
}

export interface MapStroke {
  id: ID;
  color: string;
  width: number; // in fractions of map width * 1000 (i.e. 3 = 0.3%)
  points: [number, number][]; // 0..1 fractions
}

export interface MapDoc {
  id: ID;
  bookId: ID;
  name: string;
  imageDataUrl?: string; // uploaded map image (optional)
  background: 'parchment' | 'sea' | 'plain';
  aspect: number; // width / height of the canvas
  pins: MapPin[];
  strokes: MapStroke[];
  createdAt: number;
  updatedAt: number;
}

// ---------- Mood boards ----------
export interface MoodBoard {
  id: ID;
  bookId: ID;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface MoodItem {
  id: ID;
  bookId: ID;
  boardId: ID; // mood board id
  kind: 'image' | 'text' | 'color';
  imageDataUrl?: string;
  caption: string;
  text?: string;
  color?: string;
  noteId?: ID | null;
  x: number; // px on the canvas
  y: number;
  w: number;
  h: number;
  z: number;
  createdAt: number;
}

export interface VisualBackup {
  relations: Relation[];
  webNodes: WebNode[];
  storyColumns: StoryColumn[];
  storyCards: StoryCard[];
  maps: MapDoc[];
  moodBoards: MoodBoard[];
  moodItems: MoodItem[];
}
