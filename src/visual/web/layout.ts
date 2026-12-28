import type { Note, Board } from '../../data/types';

export const NODE_W = 120;
export const PORTRAIT = 84;
export const RING = 3;
/** Radius of the portrait including its ring; also where edges are clipped. */
export const NODE_R = PORTRAIT / 2 + RING;

export interface Pt { x: number; y: number }

/** Top-left positions for `count` nodes spread on a circle around `center` (node centres). */
export function circleLayout(count: number, center: Pt, minRadius = 260): Pt[] {
  if (count === 0) return [];
  if (count === 1) return [{ x: center.x - NODE_W / 2, y: center.y - NODE_R }];
  const radius = Math.max(minRadius, (count * 210) / (2 * Math.PI));
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { x: center.x + Math.cos(a) * radius - NODE_W / 2, y: center.y + Math.sin(a) * radius - NODE_R };
  });
}

/** The note's "Role" attribute value, if any. */
export function roleOf(note: Note): string {
  const find = (attrs: { key: string; value: string }[]) => attrs.find((a) => a.key.trim().toLowerCase() === 'role')?.value?.trim();
  const direct = find(note.attributes);
  if (direct) return direct;
  for (const g of note.groups) {
    const v = find(g.attributes);
    if (v) return v;
  }
  return '';
}

export function ringColor(note: Note, board: Board | undefined): string {
  const text = `${roleOf(note)} ${note.title} ${board?.name ?? ''}`.toLowerCase();
  if (/antagonist|villain/.test(text)) return '#dc2626';
  if (/protagonist|hero|main character|lead/.test(text)) return '#3b82f6';
  return '#64748b';
}

export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
