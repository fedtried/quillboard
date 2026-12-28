// "Fantasy starter kit": creates the recommended board structure for a new fantasy / adventure
// project — boards, folders and seed notes — so planning opens with a shape instead of a blank page.
import { db } from './db';
import { createBoard, createFolder, createNote, updateNote } from './repo';
import { templateById } from './templates';
import type { ID } from './types';

const T = (id: string) => templateById(id);

/** Convert plain text lines to a TipTap doc (one paragraph per line; lines starting with "- " become bullets). */
function textDoc(lines: string[]) {
  const content: unknown[] = [];
  let bullets: string[] | null = null;
  const flush = () => {
    if (bullets) {
      content.push({ type: 'bulletList', content: bullets.map((b) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: b }] }] })) });
      bullets = null;
    }
  };
  for (const l of lines) {
    if (l.startsWith('- ')) { (bullets ??= []).push(l.slice(2)); continue; }
    flush();
    if (l.startsWith('## ')) content.push({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: l.slice(3) }] });
    else if (l.trim()) content.push({ type: 'paragraph', content: [{ type: 'text', text: l }] });
  }
  flush();
  return { type: 'doc', content };
}

export interface StarterKitResult { charactersBoardId: ID; boardIds: ID[] }

export async function createFantasyStarterKit(bookId: ID): Promise<StarterKitResult> {
  const existing = await db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).toArray();
  const names = new Set(existing.map((b) => b.name.toLowerCase()));
  const boardIds: ID[] = [];

  // Reuse an existing board with the same name instead of creating a duplicate.
  const board = async (name: string) => {
    const found = existing.find((b) => b.name.toLowerCase() === name.toLowerCase());
    if (found) return found.id;
    const b = await createBoard(bookId, name);
    names.add(name.toLowerCase());
    boardIds.push(b.id);
    return b.id;
  };
  const folder = (boardId: ID, name: string, parentId: ID | null = null) => createFolder(boardId, parentId, name).then((f) => f.id);
  const note = async (boardId: ID, folderId: ID | null, title: string, templateId?: string, body?: string[], description?: string) => {
    const n = await createNote(boardId, folderId, templateId ? T(templateId) : undefined, title);
    const patch: Record<string, unknown> = { title };
    if (body) patch.content = textDoc(body);
    if (description) patch.description = description;
    await updateNote(n.id, patch);
    return n.id;
  };

  // ---- Characters ----
  const characters = await board('Characters');
  const protagonists = await folder(characters, 'Protagonists');
  const antagonists = await folder(characters, 'Antagonists');
  const supporting = await folder(characters, 'Supporting');
  await folder(characters, 'Groups & Families');
  await note(characters, protagonists, 'Protagonist', 'protagonist');
  await note(characters, antagonists, 'Antagonist', 'antagonist');
  await note(characters, supporting, 'Supporting character', 'supporting');
  await note(characters, null, 'Relationships', undefined, [
    'Map who loves, owes, fears and resents whom. One line per pair.',
    '- Hero ↔ Mentor: ',
    '- Hero ↔ Rival: ',
    '- Hero ↔ Antagonist: ',
  ], 'Who matters to whom, and why.');

  // ---- World ----
  const world = await board('World');
  const locations = await folder(world, 'Locations');
  const cultures = await folder(world, 'Cultures');
  const factions = await folder(world, 'Factions');
  const religion = await folder(world, 'Religion & Myth');
  const history = await folder(world, 'History & Timeline');
  const creatures = await folder(world, 'Creatures');
  const artifacts = await folder(world, 'Artifacts');
  const languages = await folder(world, 'Languages & Names');
  await note(world, locations, 'Location', 'location');
  await note(world, cultures, 'Culture / People', 'culture');
  await note(world, factions, 'Faction / Organization', 'faction');
  await note(world, religion, 'Religion / Myth', 'religion');
  await note(world, history, 'Historical era / Event', 'history');
  await note(world, history, 'Master timeline', undefined, [
    'List eras oldest → newest. Keep dates relative to one anchor event (e.g. "Year 0 = the Sundering").',
    '## Eras',
    '- Age of … (dates): ',
    '- Age of … (dates): ',
    '## Within the story',
    '- Day 1: ',
  ], 'Every date in the book, in one place.');
  await note(world, creatures, 'Creature', 'creature');
  await note(world, artifacts, 'Artifact / Item', 'artifact');
  await note(world, languages, 'Naming conventions', undefined, [
    'Decide the sound of each culture before naming anyone, so names signal origin.',
    '- Culture A: syllables, typical endings, example names',
    '- Culture B: …',
    '- Place names: suffixes for cities, rivers, mountains',
    '- Forbidden: names that look alike (two characters starting with the same letter in one scene)',
  ], 'How each people names things.');

  // ---- Magic ----
  const magic = await board('Magic');
  const system = await folder(magic, 'System');
  await folder(magic, 'Spells & Abilities');
  await folder(magic, 'Institutions');
  await note(magic, system, 'Magic system', 'magic');
  await note(magic, null, 'Rules & limits checklist', undefined, [
    "Sanderson's Laws, as a checklist to run before each magic scene:",
    '- 1. An author\'s ability to solve conflict with magic is proportional to how well the reader understands it.',
    '- 2. Limitations > powers. What it cannot do matters more than what it can.',
    '- 3. Expand what you have before adding something new.',
    '## Our hard limits',
    '- ',
    '## What it costs',
    '- ',
    '## What the reader knows by the climax',
    '- ',
  ], "The three laws, plus this book's own limits.");

  // ---- Plot ----
  const plot = await board('Plot');
  const premise = await folder(plot, 'Premise & Theme');
  const outlines = await folder(plot, 'Outlines');
  await folder(plot, 'Subplots');
  await folder(plot, 'Series arc');
  await note(plot, premise, 'Premise', undefined, [
    'One sentence: [protagonist] must [goal] or else [stakes], but [obstacle].',
    '',
    'Theme (one word, then one question the book argues about):',
  ], 'The book in one line.');
  const hj = await note(plot, outlines, "Hero's Journey (primary)", 'heros-journey');
  await note(plot, outlines, 'Seven-Point skeleton', 'seven-point');
  await note(plot, outlines, 'Save the Cat beats', 'save-the-cat');
  await updateNote(hj, { pinned: true });

  // ---- Scenes ----
  const scenes = await board('Scenes');
  const act1 = await folder(scenes, 'Act 1');
  await folder(scenes, 'Act 2');
  await folder(scenes, 'Act 3');
  await note(scenes, act1, 'Chapter 1', 'chapter-card');
  await note(scenes, act1, 'Scene: opening', 'scene');

  // ---- Research & Continuity ----
  const research = await board('Research & Continuity');
  await folder(research, 'Inspiration');
  await folder(research, 'Reference');
  const bible = await folder(research, 'Series bible');
  const open = await folder(research, 'Open questions');
  await note(research, bible, 'Continuity log', undefined, [
    'Update this FIRST when something changes, then fix the manuscript.',
    '## Names & aliases',
    '- ',
    '## Who knows what (and when they learned it)',
    '- ',
    '## Items held / lost',
    '- ',
    '## Injuries & recovery',
    '- ',
    '## Travel times & distances',
    '- ',
  ], 'The facts that must never contradict.');
  await note(research, bible, 'Trivia', undefined, [
    'Throwaway details readers will remember: eye colours, horse names, the inn\'s sign, what the hero can\'t eat.',
    '- ',
  ], 'Small facts, so you never contradict them.');
  await note(research, open, 'Open questions', undefined, [
    'Things you have not decided yet. Resolve each before the scene that needs it.',
    '- ',
  ], 'Decisions still pending.');

  return { charactersBoardId: characters, boardIds };
}
