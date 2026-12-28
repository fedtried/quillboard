import { Users, Globe2, Sparkles, Route, Clapperboard, BookMarked, MapPin, Swords, Scroll, Landmark, Lightbulb, StickyNote, type LucideIcon } from 'lucide-react';

/** Picks a distinct icon for a planning board from its name, so boards are tellable apart at a glance. */
export function boardIcon(name: string): LucideIcon {
  const n = name.toLowerCase();
  if (/character|cast|people|person/.test(n)) return Users;
  if (/world|setting|geograph|map/.test(n)) return Globe2;
  if (/magic|spell|power|arcane/.test(n)) return Sparkles;
  if (/plot|outline|structure|arc/.test(n)) return Route;
  if (/scene|chapter|beat/.test(n)) return Clapperboard;
  if (/research|continuity|bible|reference|notes/.test(n)) return BookMarked;
  if (/location|place|city|region/.test(n)) return MapPin;
  if (/faction|war|conflict|politic/.test(n)) return Swords;
  if (/history|timeline|lore|myth|religion/.test(n)) return Scroll;
  if (/culture|society|kingdom/.test(n)) return Landmark;
  if (/idea|inspiration|brainstorm/.test(n)) return Lightbulb;
  return StickyNote;
}
