import { MapPin, Castle, Anchor, Ship, Home, Skull, Swords, Landmark, Tent, Mountain, Trees, Waves, Flag, Star, Key, Flame, Church, Wine, Gem, type LucideIcon } from 'lucide-react';

export const PIN_ICONS: Record<string, LucideIcon> = { MapPin, Castle, Anchor, Ship, Home, Skull, Swords, Landmark, Tent, Mountain, Trees, Waves, Flag, Star, Key, Flame, Church, Wine, Gem };
export const PIN_ICON_NAMES = Object.keys(PIN_ICONS);
export const pinIcon = (name: string): LucideIcon => PIN_ICONS[name] ?? MapPin;

export const MAP_COLORS: { name: string; value: string }[] = [
  { name: 'Ink black', value: '#1f1a14' },
  { name: 'Sea blue', value: '#2b6a8f' },
  { name: 'Forest green', value: '#3f6b3a' },
  { name: 'Blood red', value: '#9b2226' },
  { name: 'Gold', value: '#c8962b' },
  { name: 'Purple', value: '#6b3fa0' },
  { name: 'Grey', value: '#7a7a7a' },
  { name: 'White', value: '#ffffff' },
];

export const PEN_WIDTHS: { name: string; value: number }[] = [
  { name: 'Thin', value: 2 },
  { name: 'Medium', value: 4 },
  { name: 'Thick', value: 8 },
];

export type MapTool = 'select' | 'pin' | 'pen' | 'eraser';
