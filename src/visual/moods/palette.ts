import { useEffect, useMemo, useRef, useState } from 'react';
import type { MoodItem } from '../../data/visualTypes';

interface Bin { r: number; g: number; b: number; frac: number }

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image')); i.src = src; });
}

/** Dominant colour bins of one image: 48px sample, 4 bits per channel. */
export async function sampleImage(src: string): Promise<Bin[]> {
  const img = await load(src);
  const s = 48 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * Math.min(1, s)));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * Math.min(1, s)));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const counts = new Map<number, number>();
  let total = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    counts.set(k, (counts.get(k) ?? 0) + 1); total++;
  }
  if (!total) return [];
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
    .map(([k, n]) => ({ r: ((k >> 8) << 4) + 8, g: (((k >> 4) & 15) << 4) + 8, b: ((k & 15) << 4) + 8, frac: n / total }));
}

const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

/** Merge bins from several images into at most `max` distinct hex colours. */
export function mergePalette(lists: Bin[][], max = 6): string[] {
  const all = lists.flat().sort((a, b) => b.frac - a.frac);
  const clusters: { r: number; g: number; b: number; w: number }[] = [];
  for (const c of all) {
    const m = clusters.find((k) => Math.hypot(k.r - c.r, k.g - c.g, k.b - c.b) < 48);
    if (m) { const w = m.w + c.frac; m.r = (m.r * m.w + c.r * c.frac) / w; m.g = (m.g * m.w + c.g * c.frac) / w; m.b = (m.b * m.w + c.b * c.frac) / w; m.w = w; }
    else clusters.push({ r: c.r, g: c.g, b: c.b, w: c.frac });
  }
  const total = clusters.reduce((s, k) => s + k.w, 0) || 1;
  return clusters.sort((a, b) => b.w - a.w)
    .filter((k) => {
      const extreme = (k.r > 235 && k.g > 235 && k.b > 235) || (k.r < 25 && k.g < 25 && k.b < 25);
      return !extreme || k.w / total > 0.4;
    })
    .slice(0, max).map((k) => `#${hex(k.r)}${hex(k.g)}${hex(k.b)}`);
}

/** Lazily computed, cached per item id. */
export function usePalette(items: MoodItem[]): string[] {
  const cache = useRef(new Map<string, Bin[]>());
  const [tick, setTick] = useState(0);
  const itemsRef = useRef(items); itemsRef.current = items;
  const key = items.filter((i) => i.kind === 'image').map((i) => i.id).join(',');
  useEffect(() => {
    let dead = false;
    const todo = itemsRef.current.filter((i) => i.kind === 'image' && i.imageDataUrl && !cache.current.has(i.id));
    if (!todo.length) return;
    (async () => {
      for (const it of todo) {
        const bins = await sampleImage(it.imageDataUrl as string).catch(() => [] as Bin[]);
        if (dead) return;
        cache.current.set(it.id, bins);
      }
      setTick((t) => t + 1);
    })();
    return () => { dead = true; };
  }, [key]);
  return useMemo(() => {
    const lists = key ? key.split(',').map((id) => cache.current.get(id)).filter((b): b is Bin[] => !!b && b.length > 0) : [];
    return mergePalette(lists, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);
}
