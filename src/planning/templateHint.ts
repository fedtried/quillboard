// Finds the plain-language hint for a note field. Notes don't have to remember which template they came from:
// new notes store `templateId`, and older notes are recognised by how closely their fields match a template.
import { NOTE_TEMPLATES } from '../data/templates';
import { TEMPLATE_HELP, GENERIC_HELP } from '../data/templateHelp';
import type { Note, Attribute, AttributeGroup } from '../data/types';

const norm = (s: string) => s.trim().toLowerCase();

interface Shape { keys: Set<string>; groups: Set<string> }

const TEMPLATE_SHAPES: { id: string; name: string; shape: Shape; keyCount: number; groupCount: number }[] = NOTE_TEMPLATES.map((t) => {
  const keys = new Set([...t.attributes.map((a) => norm(a.key)), ...t.groups.flatMap((g) => g.attributes.map((a) => norm(a.key)))]);
  return { id: t.id, name: t.name, shape: { keys, groups: new Set(t.groups.map((g) => norm(g.name))) }, keyCount: keys.size, groupCount: t.groups.length };
});

/** Which template does this note's field layout most resemble? Returns undefined when nothing fits well. */
export function detectTemplateId(note: Pick<Note, 'templateId' | 'attributes' | 'groups'>): string | undefined {
  if (note.templateId && TEMPLATE_HELP[note.templateId]) return note.templateId;
  const keys = new Set([...note.attributes.map((a) => norm(a.key)), ...note.groups.flatMap((g) => g.attributes.map((a) => norm(a.key)))].filter(Boolean));
  const groups = new Set(note.groups.map((g) => norm(g.name)).filter(Boolean));
  if (keys.size === 0) return undefined;
  let best: string | undefined;
  let bestScore = 0;
  for (const t of TEMPLATE_SHAPES) {
    let k = 0; keys.forEach((x) => { if (t.shape.keys.has(x)) k++; });
    let g = 0; groups.forEach((x) => { if (t.shape.groups.has(x)) g++; });
    const score = (k + 2 * g) / (t.keyCount + 2 * t.groupCount);
    if (score > bestScore) { bestScore = score; best = t.id; }
  }
  return bestScore >= 0.4 ? best : undefined;
}

function lookup(map: Record<string, string> | undefined, key: string): string | undefined {
  if (!map) return undefined;
  if (map[key]) return map[key];
  const n = norm(key);
  for (const k of Object.keys(map)) if (norm(k) === n) return map[k];
  return undefined;
}

export interface HintSource { templateId?: string; keyHint: (key: string, groupName?: string) => string | undefined; groupHint: (name: string) => string | undefined; about?: string; templateName?: string }

/** Build a hint resolver for one note. Handles notes that had several templates appended by also searching by group name. */
export function hintSource(note: Pick<Note, 'templateId' | 'attributes' | 'groups'>): HintSource {
  const templateId = detectTemplateId(note);
  const help = templateId ? TEMPLATE_HELP[templateId] : undefined;
  const keyHint = (key: string, groupName?: string): string | undefined => {
    if (!key.trim()) return undefined;
    const own = lookup(help?.keys, key);
    // Prefer a template that has this exact group and key (a later-appended template may reuse a key name differently).
    if (groupName) {
      for (const t of NOTE_TEMPLATES) {
        if (t.groups.some((g) => norm(g.name) === norm(groupName) && g.attributes.some((a) => norm(a.key) === norm(key)))) {
          const h = lookup(TEMPLATE_HELP[t.id]?.keys, key);
          if (h) return t.id === templateId && own ? own : h;
        }
      }
    }
    if (own) return own;
    for (const t of NOTE_TEMPLATES) {
      if (t.attributes.some((a) => norm(a.key) === norm(key)) || t.groups.some((g) => g.attributes.some((a) => norm(a.key) === norm(key)))) {
        const h = lookup(TEMPLATE_HELP[t.id]?.keys, key);
        if (h && !templateId) return h;
      }
    }
    return lookup(GENERIC_HELP, key.toLowerCase());
  };
  const groupHint = (name: string): string | undefined => {
    const own = lookup(help?.groups, name);
    if (own) return own;
    for (const t of NOTE_TEMPLATES) { const h = lookup(TEMPLATE_HELP[t.id]?.groups, name); if (h && t.groups.some((g) => norm(g.name) === norm(name))) return h; }
    return undefined;
  };
  return { templateId, keyHint, groupHint, about: help?.about, templateName: templateId ? NOTE_TEMPLATES.find((t) => t.id === templateId)?.name : undefined };
}

export type { Attribute, AttributeGroup };
