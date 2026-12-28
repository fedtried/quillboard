import type { Note } from '../../data/types';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Small circular avatar: the note's image, else initials. */
export default function Avatar({ note, name, size = 22 }: { note?: Note; name: string; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (note?.imageDataUrl) return <img className="st-avatar" src={note.imageDataUrl} alt="" title={name} style={style} />;
  return <span className="st-avatar" title={name} style={style}>{note ? initials(name) : '?'}</span>;
}
