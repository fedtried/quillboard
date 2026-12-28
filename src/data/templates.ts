import type { NoteTemplate } from './types';

// Planning note templates for fantasy / adventure fiction.
// Character fields follow K.M. Weiland's arc model (Ghost → Lie → Want vs Need → Truth);
// the magic template follows Sanderson's Laws; plot templates are Vogler, Snyder/Brody and Dan Wells.

export type TemplateCategory = 'Characters' | 'World' | 'Magic' | 'Plot' | 'Scenes';

const A = (...keys: string[]) => keys.map((key) => ({ key, value: '' }));
const G = (name: string, ...keys: string[]) => ({ name, attributes: A(...keys) });
const Q = (...qs: string[]) => qs.map((question) => ({ question }));

export interface FantasyTemplate extends NoteTemplate {
  category: TemplateCategory;
}

export const NOTE_TEMPLATES: FantasyTemplate[] = [
  // ---------- Characters ----------
  {
    id: 'protagonist', category: 'Characters', name: 'Protagonist',
    description: 'Hero with a full arc engine (Ghost → Lie → Want vs Need → Truth) and world ties.',
    attributes: A('Name', 'Role', 'Age / Race', 'Occupation', 'Arc type'),
    groups: [
      G('Identity', 'Appearance', 'Voice / Quirk', 'Home', 'Skills', 'Signature gear'),
      G('Arc', 'Ghost / Wound', 'Lie believed', 'Want', 'Need', 'Truth learned'),
      G('Stakes', 'Fear', 'Flaw', 'Strength', "What they'd sacrifice", 'Deadline'),
      G('Ties', 'Mentor', 'Ally', 'Rival', 'Magic access', 'Faction'),
    ],
    qa: Q('What past event made the Lie feel true?', "What do they want, and why can't they just take it?", 'What truth will they resist most?', 'What does pursuing the Want cost the Need?', 'How does their culture shape their blind spot?', 'What choice do they make at the lowest point?'),
  },
  {
    id: 'antagonist', category: 'Characters', name: 'Antagonist',
    description: 'Opposing force with its own sympathetic logic.',
    attributes: A('Name', 'Type', 'Title', 'Power base', 'Arc type'),
    groups: [
      G('Goal', 'Want', 'Need', 'Lie believed', 'Ideal', 'Methods'),
      G('Power', 'Magic / Army / Resources', 'Weakness', 'Lieutenants', 'Lair'),
      G('Mirror', 'Shared trait with hero', 'Where they diverge', 'Fatal flaw'),
    ],
    qa: Q('What do they believe is right?', 'What wound shaped them?', "Why can't the hero ignore them?", 'What do they offer the hero?', 'What would defeat them, in character terms?', 'What are they doing offstage in Act 1?'),
  },
  {
    id: 'supporting', category: 'Characters', name: 'Supporting character',
    description: 'Ally, mentor, foil or rival.',
    attributes: A('Name', 'Role', 'Loyalty', 'Species / Race', 'Faction'),
    groups: [
      G('Function', 'Plot job', 'Theme voice', 'Skill gap filled', 'Secret'),
      G('Bond', 'Relation to hero', 'Conflict point', 'Betrayal risk', 'Growth'),
      G('Quick', 'Look', 'Speech tic', 'Want', 'Fear'),
    ],
    qa: Q('What does the hero lack that they provide?', 'What do they want that clashes with the hero?', 'Do they have a secret?', 'Can they die, and what changes if they do?', 'What makes them memorable in one line?', 'When do they exit or turn?'),
  },
  // ---------- World ----------
  {
    id: 'location', category: 'World', name: 'Location',
    description: 'City, region, landmark or dungeon.',
    attributes: A('Name', 'Type', 'Region', 'Ruler / Owner', 'Climate'),
    groups: [
      G('Sensory', 'Sights', 'Sounds', 'Smells', 'Mood', 'Light'),
      G('Society', 'Population', 'Economy', 'Law', 'Dangers', 'Key NPCs'),
      G('Story', 'Secrets', 'Scenes set here', 'Map notes', 'History hook'),
    ],
    qa: Q('What is the first impression on arrival?', 'What does it export, eat and fear?', 'Who rules, and who resents it?', 'What hidden space exists here?', 'What past event left a mark?', 'What choice is forced here?'),
  },
  {
    id: 'culture', category: 'World', name: 'Culture / People',
    description: 'A race, species or ethnic culture.',
    attributes: A('Name', 'Homeland', 'Population', 'Lifespan', 'Language'),
    groups: [
      G('Body', 'Traits', 'Strengths', 'Weaknesses', 'Magic affinity'),
      G('Society', 'Government', 'Class', 'Family', 'Economy', 'Law'),
      G('Customs', 'Food', 'Dress', 'Rites', 'Taboos', 'Greetings', 'Naming'),
      G('Views', 'Of outsiders', 'Of magic', 'Gods', 'Allies', 'Enemies'),
    ],
    qa: Q('What do they value above all?', 'What is rude, and what is sacred?', 'How do they bury the dead?', 'What do they believe about other peoples?', 'What stereotype about them is untrue?', 'How do they make a living?'),
  },
  {
    id: 'faction', category: 'World', name: 'Faction / Organization',
    description: 'Order, guild, court, army or cult.',
    attributes: A('Name', 'Type', 'Leader', 'Seat', 'Size'),
    groups: [
      G('Purpose', 'Public goal', 'Secret goal', 'Ideology', 'Methods'),
      G('Structure', 'Ranks', 'Membership', 'Funding', 'Rites'),
      G('Relations', 'Allies', 'Enemies', 'Rivals', 'Leverage'),
    ],
    qa: Q('What do they say they want, and what do they actually want?', 'How does one join or leave?', 'Who is the internal dissident?', 'What resource do they control?', 'Who would they sell out?', 'How do commoners see them?'),
  },
  {
    id: 'creature', category: 'World', name: 'Creature',
    description: 'Bestiary entry.',
    attributes: A('Name', 'Type', 'Size', 'Habitat', 'Danger'),
    groups: [
      G('Biology', 'Diet', 'Senses', 'Lifespan', 'Abilities', 'Weakness'),
      G('Behavior', 'Social', 'Hunting', 'Intelligence', 'Temper'),
      G('Lore', 'Myth', 'Uses', 'Hunted for', 'Related species'),
    ],
    qa: Q('How does it kill, and how can it be killed?', 'What do people believe about it that is false?', 'What does it want?', 'Which scene features it?', 'How has it shaped travel and trade?', 'What is its tell before it attacks?'),
  },
  {
    id: 'artifact', category: 'World', name: 'Artifact / Item',
    description: 'Weapon, relic, tool or treasure.',
    attributes: A('Name', 'Type', 'Holder', 'Origin', 'Power'),
    groups: [
      G('Powers', 'Effect', 'Cost', 'Limit', 'Trigger', 'Curse'),
      G('History', 'Maker', 'Era', 'Past owners', 'Legends', 'Current location'),
      G('Story', 'Who wants it', 'Plot function', 'Fate', 'Replica?'),
    ],
    qa: Q('What does it do, and what does it cost?', 'Who made it and why?', 'Who would kill for it?', 'What happens if it is destroyed?', 'What does it reveal about its wielder?', 'How does the rumor differ from the truth?'),
  },
  {
    id: 'religion', category: 'World', name: 'Religion / Myth',
    description: 'Faith, pantheon or creation story.',
    attributes: A('Name', 'Deities', 'Followers', 'Clergy', 'Holy sites'),
    groups: [
      G('Beliefs', 'Creation', 'Afterlife', 'Ethics', 'Taboos', 'Prophecy'),
      G('Practice', 'Rites', 'Holidays', 'Symbols', 'Texts', 'Clergy ranks'),
      G('Truth', 'What is real', 'Magic link', 'Heresies', 'Schisms'),
    ],
    qa: Q('How did the world begin, according to this faith?', 'What is actually true in the story?', 'Who profits from the doctrine?', 'What heresy threatens it?', 'How does it use magic, or deny it?', 'Which prophecy is mistranslated?'),
  },
  {
    id: 'history', category: 'World', name: 'Historical era / Event',
    description: 'Timeline entry: a war, fall, founding or age.',
    attributes: A('Name', 'Start', 'End', 'Era', 'Region'),
    groups: [
      G('Facts', 'Cause', 'Key figures', 'Outcome', 'Casualties', 'Changes'),
      G('Memory', 'Official version', 'Hidden truth', 'Monuments', 'Songs / Myths'),
      G('Impact', 'On magic', 'On politics', 'On the hero', 'Grudges'),
    ],
    qa: Q('What triggered it?', 'Who won, and who writes the history?', 'What was lost or forgotten?', 'What artifacts or ruins remain?', 'What does it explain about today?', 'When does the truth come out?'),
  },
  // ---------- Magic ----------
  {
    id: 'magic', category: 'Magic', name: 'Magic system',
    description: "Rules, costs and limits (Sanderson's Laws: limitations matter more than powers).",
    attributes: A('Name', 'Hardness (hard/soft)', 'Source', 'Users', 'Rarity'),
    groups: [
      G('Mechanics', 'How it works', 'Methods', 'Range', 'Learning path'),
      G('Limits', 'Cost of magic', 'Hard limit', 'Weakness', 'Risk', 'Taboo'),
      G('Society', 'Laws', 'Institutions', 'Class effect', 'Black market'),
      G('Story', 'Reader-known rules', 'Hidden rules', 'Climax use', 'Ripple effects'),
    ],
    qa: Q('What can it NOT do?', 'What does each use cost the user?', 'What will the reader understand by the climax?', 'How has it changed daily life?', 'Who is excluded from it?', 'What existing power can I deepen instead of adding a new one?'),
  },
  // ---------- Plot ----------
  {
    id: 'heros-journey', category: 'Plot', name: "Plot outline: Hero's Journey",
    description: "Vogler's 12 stages. The best macro spine for adventure fantasy.",
    attributes: A('Title', 'Premise', 'Hero', 'Theme', 'Status'),
    groups: [
      G('Act 1', 'Ordinary World', 'Call to Adventure', 'Refusal of the Call', 'Meeting the Mentor', 'Crossing the Threshold'),
      G('Act 2', 'Tests, Allies, Enemies', 'Approach to the Inmost Cave', 'Ordeal', 'Reward'),
      G('Act 3', 'The Road Back', 'Resurrection', 'Return with the Elixir'),
    ],
    qa: Q('What is the Ordinary World, and what is lacking in it?', 'What call arrives, and why is it refused?', 'Who is the mentor, and what gift do they give?', 'What is the threshold, the point of no return?', 'What is the Ordeal, the death-like moment?', 'What elixir comes home, and what has changed?'),
  },
  {
    id: 'save-the-cat', category: 'Plot', name: 'Plot outline: Save the Cat',
    description: '15 beats (Snyder / Brody). A pacing overlay for the whole book.',
    attributes: A('Title', 'Genre type', 'Theme', 'Hero', 'Status'),
    groups: [
      G('Act 1', 'Opening Image', 'Theme Stated', 'Setup', 'Catalyst', 'Debate', 'Break into Two'),
      G('Act 2', 'B Story', 'Fun and Games', 'Midpoint', 'Bad Guys Close In', 'All Is Lost', 'Dark Night of the Soul'),
      G('Act 3', 'Break into Three', 'Finale', 'Final Image'),
    ],
    qa: Q('What image shows the "before" world?', 'What line states the theme?', 'What event upends life around the 10% mark?', 'Is the midpoint a false victory or a false defeat?', 'What is lost at All Is Lost?', 'How does the final image mirror the opening?'),
  },
  {
    id: 'seven-point', category: 'Plot', name: 'Plot outline: Seven-Point',
    description: "Dan Wells' structure. Start at the Resolution and work backwards.",
    attributes: A('Title', 'Hook idea', 'Resolution idea', 'Theme', 'Status'),
    groups: [G('Points', 'Hook', 'Plot Turn 1', 'Pinch 1', 'Midpoint', 'Pinch 2', 'Plot Turn 2', 'Resolution')],
    qa: Q('Where does the hero start, the opposite of the Resolution?', 'What turn commits them to the quest?', "What pressure shows the antagonist's power?", 'How does the Midpoint move them from reaction to action?', 'What second pressure strips away their resources?', 'What last piece enables the Resolution?'),
  },
  {
    id: 'heist', category: 'Plot', name: 'Plot outline: Heist',
    description: 'The classic heist spine: mark, prize, crew, plan, recon, complication, the job before the job, execution, twist, reveal.',
    attributes: A('Title', 'The prize (X)', 'The mark', 'The client', 'Deadline / clock'),
    groups: [
      G('Setup', 'Why the client needs thieves', 'Why this crew', 'What each member brings', 'Who is the outsider', 'What the outsider hides'),
      G('The plan', 'The way in', 'The obstacle', 'The distraction', 'The way out', 'What could go wrong'),
      G('Recon gone wrong', 'What is learned', 'Who is exposed', 'Whose fault', 'The fallout'),
      G('The job before the job', 'What is still missing', 'Who must work together', 'Cost of getting it', 'New information'),
      G('Execution', 'The twist (who else wants X)', 'The sacrifice', 'How they still win', 'What is really stolen', 'The hook'),
    ],
    qa: Q('Why can\'t the client simply buy or take the prize?', 'What does the prize mean to the protagonist personally?', 'What is the outsider lying about, and when is it found out?', 'Which rule of the ball or vault makes the plan hard?', 'Who tips off the guards, and why?', 'What do they decide to do with the prize at the end?'),
  },
  // ---------- Scenes ----------
  {
    id: 'scene', category: 'Scenes', name: 'Scene',
    description: 'Scene & Sequel unit: goal, conflict, disaster, then reaction, dilemma, decision.',
    attributes: A('Title', 'POV', 'Setting', 'Time', 'Chapter'),
    groups: [
      G('Scene', 'Goal', 'Conflict', 'Disaster', 'Stakes', 'Outcome'),
      G('Sequel', 'Reaction', 'Dilemma', 'Decision', 'Emotion'),
      G('Tracking', 'Plot beat', 'Reveals', 'Foreshadowing', 'Characters present'),
    ],
    qa: Q('What does the POV character want right now?', 'What stands in the way?', 'How does it go worse than expected?', 'How do they react emotionally?', 'What are the bad options?', 'What decision sets up the next scene?'),
  },
  {
    id: 'chapter-card', category: 'Scenes', name: 'Chapter outline card',
    description: 'One card per chapter, with continuity tracking.',
    attributes: A('Chapter', 'POV', 'Word target', 'Status', 'Beat'),
    groups: [
      G('Content', 'Summary', 'Opening hook', 'Turn', 'End hook'),
      G('Threads', 'Plot', 'Subplot', 'Magic shown', 'Reveal'),
      G('Continuity', 'Date / Day', 'Place', 'Injuries', 'Items held'),
    ],
    qa: Q('What changes by the end?', 'What question opens it?', 'What new information does the reader get?', 'What question ends it?', 'What is the emotional beat?', 'What must be set up here for later?'),
  },
];

export const TEMPLATE_CATEGORIES: TemplateCategory[] = ['Characters', 'World', 'Magic', 'Plot', 'Scenes'];

export function templateById(id: string): FantasyTemplate | undefined {
  return NOTE_TEMPLATES.find((t) => t.id === id);
}
