import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import type { Note } from '../../data/types';
import type { StoryCard, StoryColumn } from '../../data/visualTypes';
import { LANE_COLORS } from './templates';

const maxOrder = (rows: { order: number }[]) => rows.reduce((m, r) => Math.max(m, r.order), -1);

/** Append lanes after the existing ones. Returns the new columns. */
export async function addLanes(bookId: string, names: string[]): Promise<StoryColumn[]> {
  const existing = await db.storyColumns.where('bookId').equals(bookId).toArray();
  let order = maxOrder(existing) + 1;
  const cols: StoryColumn[] = names.map((name, i) => ({ id: newId(), bookId, name, color: LANE_COLORS[(existing.length + i) % LANE_COLORS.length], order: order++ }));
  await db.storyColumns.bulkAdd(cols);
  return cols;
}

export async function addCard(bookId: string, columnId: string): Promise<StoryCard> {
  const inLane = await db.storyCards.where('columnId').equals(columnId).toArray();
  const t = now();
  const card: StoryCard = { id: newId(), bookId, columnId, order: maxOrder(inLane) + 1, title: '', text: '', noteId: null, chapterId: null, characterIds: [], createdAt: t, updatedAt: t };
  await db.storyCards.add(card);
  return card;
}

export async function deleteLane(columnId: string) {
  await db.transaction('rw', db.storyColumns, db.storyCards, async () => {
    await db.storyCards.where('columnId').equals(columnId).delete();
    await db.storyColumns.delete(columnId);
  });
}

// ---------- Import from a plot note ----------
export interface PlanLane { name: string; cards: { title: string; text: string }[] }

/** Turn a note into lanes: top-level filled attributes become "Overview", each group becomes a lane. */
export function buildPlan(note: Note): PlanLane[] {
  const lanes: PlanLane[] = [];
  const overview = (note.attributes ?? []).filter((a) => a.key.trim() && a.value.trim()).map((a) => ({ title: a.key.trim(), text: a.value.trim() }));
  if (overview.length) lanes.push({ name: 'Overview', cards: overview });
  for (const g of note.groups ?? []) {
    const name = g.name.trim();
    if (!name) continue;
    lanes.push({ name, cards: (g.attributes ?? []).filter((a) => a.key.trim()).map((a) => ({ title: a.key.trim(), text: (a.value ?? '').trim() })) });
  }
  return lanes;
}

/** Does this note look like an outline worth importing? */
export function looksLikeOutline(note: Note): boolean {
  if (/^plot outline/i.test(note.title.trim())) return true;
  const groups = note.groups ?? [];
  return groups.length >= 1 && groups.reduce((n, g) => n + (g.attributes?.length ?? 0), 0) >= 3;
}

/** Create lanes and cards from a plan, merging into same-named lanes. */
export async function importPlan(bookId: string, noteId: string, plan: PlanLane[]) {
  await db.transaction('rw', db.storyColumns, db.storyCards, async () => {
    const cols = await db.storyColumns.where('bookId').equals(bookId).toArray();
    const cards = await db.storyCards.where('bookId').equals(bookId).toArray();
    let colOrder = maxOrder(cols) + 1;
    let colCount = cols.length;
    const t = now();
    for (const lane of plan) {
      let col = cols.find((c) => c.name.trim().toLowerCase() === lane.name.trim().toLowerCase());
      if (!col) {
        col = { id: newId(), bookId, name: lane.name, color: LANE_COLORS[colCount % LANE_COLORS.length], order: colOrder++ };
        colCount++;
        cols.push(col);
        await db.storyColumns.add(col);
      }
      let order = maxOrder(cards.filter((c) => c.columnId === col!.id)) + 1;
      const fresh: StoryCard[] = lane.cards.map((c) => ({ id: newId(), bookId, columnId: col!.id, order: order++, title: c.title, text: c.text, noteId, chapterId: null, characterIds: [], createdAt: t, updatedAt: t }));
      cards.push(...fresh);
      await db.storyCards.bulkAdd(fresh);
    }
  });
}
