import type { GuideLesson, GuideStage } from './types';

export const STAGES: GuideStage[] = [
  { id: 'foundations', title: 'Start here', blurb: 'What a story promises, and what kind of planner you are.' },
  { id: 'character', title: 'Characters', blurb: 'People readers will follow anywhere.' },
  { id: 'world', title: 'World and magic', blurb: 'A place with rules, costs and consequences.' },
  { id: 'plot', title: 'Plot', blurb: 'Promises, progress and payoffs.' },
  { id: 'scenes', title: 'Scenes and prose', blurb: 'Turning the plan into pages.' },
  { id: 'habits', title: 'Finishing', blurb: 'How to keep going and actually finish.' },
];

// Source links. The 2025 lecture notes are Sanderson's own posts. The 2020 series is his YouTube playlist.
const BLOG = 'https://www.brandonsanderson.com/blogs/blog/';
const L1 = { lecture: 'Lecture 1: The Philosophy of Professional Writing', url: BLOG + 'brandon-sandersons-writing-class-2025-week-1', year: '2025' };
const L2 = { lecture: 'Lecture 2: Guide to Plot', url: BLOG + 'brandon-sandersons-2025-guide-to-plot-lecture-2', year: '2025' };
const L3 = { lecture: 'Lecture 3: Overview of Story Structure', url: BLOG + 'brandon-sandersons-2025-overview-of-story-structure-lecture-3', year: '2025' };
const L4 = { lecture: 'Lecture 4: Plot Q&A', url: BLOG + 'plot-q-a-brandon-sandersons-writing-lectures-2025', year: '2025' };
const L5 = { lecture: 'Lecture 5: Proactive, Relatable and Capable Characters', url: BLOG + 'creating-proactive-relatable-and-capable-characters-brandon-sandersons-writing-lecture-5-2025', year: '2025' };
const L6 = { lecture: 'Lecture 6: Customizing Your Character', url: BLOG + 'customizing-your-character-brandon-sandersons-writing-lecture-6-2025', year: '2025' };
const L7 = { lecture: 'Lecture 7: A Guide to the Laws of Magic', url: BLOG + 'guide-to-sandersons-laws-of-magic-lecture-notes', year: '2025' };
const L8 = { lecture: 'Lecture 8: The Tools to Make Your Worlds Better', url: BLOG + 'worldbuilding-tools-lecture-2025', year: '2025' };
const L9 = { lecture: 'Lecture 9: Worldbuilding Q&A', url: BLOG + 'how-to-worldbuild-on-earth-brandon-sanderson-writing-2025', year: '2025' };
const BYU2020 = { lecture: 'BYU 2020 lectures, full playlist (plot, viewpoint, worldbuilding, characters, publishing)', url: 'https://www.youtube.com/playlist?list=PLSH_xM-KC3Zv-79sVZTTj-YA6IAqh8qeQ', year: '2020' };
const LAW1 = { lecture: "Sanderson's First Law (essay)", url: 'https://www.brandonsanderson.com/sandersons-first-law/' };
const LAW2 = { lecture: "Sanderson's Second Law (essay)", url: 'https://www.brandonsanderson.com/sandersons-second-law/' };
const LAW3 = { lecture: "Sanderson's Third Law (essay)", url: 'https://www.brandonsanderson.com/sandersons-third-law-of-magic/' };
const ZEROTH = { lecture: "Sanderson's Laws of Magic overview, including the Zeroth Law (fan wiki, not his own site)", url: 'https://coppermind.net/wiki/Sanderson%27s_Laws_of_Magic' };
const WRITING_ADVICE = { lecture: "Brandon Sanderson's Writing Advice page", url: 'https://brandonsanderson.com/writing-advice/' };

export const LESSONS: GuideLesson[] = [
  // ---------------------------------------------------------------- START HERE
  {
    id: 'first-book-is-practice',
    stage: 'foundations',
    title: 'Your first book is practice',
    minutes: 6,
    summary: 'Writing a whole book teaches you more than any lecture, so the first one is allowed to be imperfect.',
    idea: [
      'Most of what you learn about writing comes from finishing a book. Lectures and guides help, but they cannot do the learning for you.',
      'That means your first novel has a job: to teach you how to write novels. It does not have to be flawless. It has to be finished.',
      'Sanderson also says to keep two moods apart. While you draft, be the artist who plays. While you revise, be the person who makes careful, practical choices.',
    ],
    keyPoints: [
      'Finishing a book teaches you things nothing else can.',
      'A first novel is practice, and practice is allowed to be messy.',
      'Draft like an artist. Revise like a craftsperson.',
      'You only need to take what works for you from any advice.',
    ],
    example: 'A thief called Wren plans her first heist. She expects it to go perfectly, and half of it goes wrong. By the end she has learned more about vaults, crews and nerves than a year of reading would have taught her. Your first draft is her first heist.',
    pitfalls: ['Waiting until the plan feels perfect before you start.', 'Judging a rough first draft as if it were a final one.'],
    sources: [L1, WRITING_ADVICE],
    exercises: [
      {
        id: 'ex-permission',
        title: 'Give yourself permission',
        intro: 'Two quick answers. Nobody else will read them.',
        fields: [
          { id: 'why', label: 'Why do you want to write this book?', multiline: true, placeholder: 'A sentence or two is plenty.' },
          { id: 'done', label: 'What would make you proud to have finished it?', help: 'Pick something you control, like reaching the last page.', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'architect-or-gardener',
    stage: 'foundations',
    title: 'Architect or gardener?',
    minutes: 8,
    summary: 'Some writers plan first and some discover as they go, and most sit somewhere in the middle.',
    idea: [
      'Sanderson uses two pictures. An architect plans the building before laying a brick. A gardener plants a seed and finds out what grows.',
      'Almost nobody is purely one or the other. Most writers are hybrids, and the mix can change from book to book.',
      'An outline is a tool, not a rule. If the story wants to go somewhere better, you are allowed to follow it and change the plan.',
      'So the question is not which is correct. It is how much planning helps you feel calm and keep moving.',
    ],
    keyPoints: [
      'Architect: plan before drafting. Gardener: discover while drafting.',
      'Most writers are a mix of both.',
      'An outline is a guide you can change.',
      'Choose the amount of planning that keeps you writing.',
    ],
    example: 'Two writers tackle a ball heist. The architect maps every guard, door and dance in advance. The gardener knows only that the thief must steal a ring at a ball, and finds the rest by writing. Both can finish a good book.',
    pitfalls: ['Planning so much that you never begin.', 'Treating the outline as a promise you must keep.'],
    sources: [L1, BYU2020],
    exercises: [
      {
        id: 'ex-style',
        title: 'Find your mix',
        fields: [
          { id: 'leaning', label: 'Right now, do you lean architect, gardener, or somewhere between?', placeholder: 'For example: mostly gardener, but I want a rough ending.' },
          { id: 'plan-ahead', label: 'What ONE thing would you like to know before you start drafting?', help: 'Just one. It could be the ending, the vault, or a character.', multiline: true },
          { id: 'discover', label: 'What would you like to leave open and discover?', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'three-parts-of-a-story',
    stage: 'foundations',
    title: 'Plot, character, setting',
    minutes: 7,
    summary: 'A story rests on three parts, and the best moments happen where they rub against each other.',
    idea: [
      'Sanderson describes most stories as built from three things: plot (what happens), character (who it happens to) and setting (where it happens).',
      'You do not have to begin with all three. Many writers start with whichever one excites them most, then build outward.',
      'Conflict lives in the gaps between them. A character wants something, the plot blocks it, and the setting makes it harder.',
    ],
    keyPoints: [
      'Plot, character and setting are the three legs of the story.',
      'Start with the one you are most excited about.',
      'Conflict appears where the three parts meet.',
      'You can grow the other two later.',
    ],
    example: 'A thief (character) must steal a jewelled key (plot) from a flooded tower in a city built on stilts (setting). The flooding is the setting pushing back on the thief, and that is where the interesting scenes come from.',
    pitfalls: ['Feeling you must finish all three before writing a word.'],
    sources: [L2, BYU2020],
    appTip: { label: 'Open the planning notes', to: 'planning' },
    exercises: [
      {
        id: 'ex-three',
        title: 'One line for each leg',
        intro: 'Rough answers are perfect. You can change them later.',
        fields: [
          { id: 'prize', label: 'Plot: what is the crew trying to get or do?', bind: { kind: 'plot', key: 'The prize (X)', group: 'The plan' }, multiline: true },
          { id: 'want', label: 'Character: what does your main character want most?', bind: { kind: 'protagonist', key: 'Want', group: 'Arc' }, multiline: true },
          { id: 'mood', label: 'Setting: in two or three words, what does the city feel like?', bind: { kind: 'location', key: 'Mood', group: 'Sensory' } },
        ],
      },
    ],
  },
  {
    id: 'promise-progress-payoff',
    stage: 'foundations',
    title: 'Promise, progress, payoff',
    minutes: 10,
    summary: 'Your opening makes promises, the middle shows you are keeping them, and the ending delivers.',
    idea: [
      'Sanderson frames a story as three beats. The promise is what the opening tells readers to expect: the tone, the kind of story, and the main character\'s goal.',
      'The progress is how you show the story moving toward that promise. This is not only action. Learning a secret, growing closer to someone or changing inside all count.',
      'The payoff is the answer to the promise. It works best when it surprises readers and still feels right once they see it.',
      'When readers stop, it is often because they cannot see progress. Small signposts keep them going.',
    ],
    keyPoints: [
      'Promise: the opening sets expectations about tone, goal and genre.',
      'Progress: show movement in plot, relationships or inner change.',
      'Payoff: deliver what was promised, in a way readers did not predict.',
      'Missing progress is a common reason readers drift away.',
    ],
    example: 'A first chapter shows a thief casing a vault at night, with a witty, tense tone. That promises a clever heist with a close crew. The middle shows the crew learning the vault and each other. The payoff is the vault opening in a way nobody saw coming, yet every clue was planted.',
    pitfalls: ['Promising a tense heist, then spending a hundred pages on something else.', 'Delivering a payoff readers saw coming from page ten.'],
    sources: [L2, L4],
    exercises: [
      {
        id: 'ex-promise',
        title: 'Name the promise',
        fields: [
          { id: 'promise', label: 'What does your opening promise the reader?', help: 'Tone, kind of story, and the main goal.', bind: { kind: 'plot', key: 'Promise to the reader', group: 'Promises' }, multiline: true },
          { id: 'payoff', label: 'What would a satisfying, slightly surprising payoff look like?', bind: { kind: 'plot', key: 'Payoff idea', group: 'Promises' }, multiline: true },
          { id: 'signposts', label: 'Name two ways the middle could show progress without a fight.', placeholder: 'A secret revealed, a trust earned...', multiline: true },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- CHARACTERS
  {
    id: 'three-sliders',
    stage: 'character',
    title: 'Three sliders for any character',
    minutes: 9,
    summary: 'Picture three dials: how likeable, how proactive and how competent a character is.',
    idea: [
      'Sanderson suggests thinking about a character with three sliders. One is likeability, or how easily readers connect. One is proactivity, or how much they drive the story. One is competence, or how good they are at things.',
      'A character does not need all three turned up. Most are strong in one, middling in another and still growing in the third.',
      'Seeing the sliders helps when a character feels flat. Usually one dial is stuck too low.',
    ],
    keyPoints: [
      'Likeability: do readers connect with them?',
      'Proactivity: do they make things happen?',
      'Competence: are they good at what they do?',
      'Strong in one, middling in one, growing in one is a good shape.',
    ],
    example: 'A thief is brilliant with locks (high competence) but sits waiting for orders (low proactivity). The writer nudges the proactivity dial up by having her pick the target herself. The same person now feels alive.',
    pitfalls: ['Making someone high on all three, which can feel unreal.', 'Confusing likeable with nice. Readers can connect with a difficult person.'],
    sources: [L5, BYU2020],
    appTip: { label: 'See your cast on the relationship web', to: 'web' },
    exercises: [
      {
        id: 'ex-sliders',
        title: 'Set the dials',
        intro: 'Give your main character a score from 1 to 10 on each. A rough guess is fine.',
        fields: [
          { id: 'like', label: 'Likeability (1-10)', bind: { kind: 'protagonist', key: 'Likeability (1-10)', group: 'Three scales' } },
          { id: 'pro', label: 'Proactivity (1-10)', bind: { kind: 'protagonist', key: 'Proactivity (1-10)', group: 'Three scales' } },
          { id: 'comp', label: 'Competence (1-10)', bind: { kind: 'protagonist', key: 'Competence (1-10)', group: 'Three scales' } },
          { id: 'low', label: 'Which dial is lowest, and could it grow during the book?', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'motivation-and-goal',
    stage: 'character',
    title: 'What does your character want?',
    minutes: 8,
    summary: 'Clear wants make a character feel real, and they also give you scenes.',
    idea: [
      'Sanderson says that when a character is not working, the cause is often motivation. Readers need to know what the character wants and why.',
      'A goal is the thing they are trying to get. A motivation is the reason it matters to them. Two characters can chase the same vault for very different reasons.',
      'It also helps to separate what a character wants from what they need. The want drives the plot. The need is what the story quietly teaches them.',
    ],
    keyPoints: [
      'Goal: what they are trying to get.',
      'Motivation: why it matters to them.',
      'Want and need are often different.',
      'Their choices should follow from their wants.',
    ],
    example: 'The thief wants the vault\'s gold, so she can pay off a debt. What she needs, without knowing it, is to trust her crew. Every scene where she refuses help connects to that gap.',
    pitfalls: ['A goal with no reason behind it.', 'Actions that contradict the stated want with no explanation.'],
    sources: [L5],
    exercises: [
      {
        id: 'ex-want',
        title: 'Want, need, and the clock',
        fields: [
          { id: 'want', label: 'What does your main character want, and why does it matter to them?', bind: { kind: 'protagonist', key: 'Want', group: 'Arc' }, multiline: true },
          { id: 'need', label: 'What do they need that they do not yet know?', bind: { kind: 'protagonist', key: 'Need', group: 'Arc' }, multiline: true },
          { id: 'deadline', label: 'What deadline pushes them to act now?', bind: { kind: 'protagonist', key: 'Deadline', group: 'Stakes' } },
        ],
      },
    ],
  },
  {
    id: 'flaws-and-limits',
    stage: 'character',
    title: 'Flaws, restrictions and limits',
    minutes: 9,
    summary: 'Weaknesses come in different kinds, and each one does a different job in a story.',
    idea: [
      'Sanderson separates three kinds of weakness. A flaw is something inside the character that they must overcome. A restriction is a limit they could break but choose not to. A limitation is something outside them that they must work around.',
      'Flaws make a character relatable and drive their growth. Limitations make them resourceful, because they have to find clever ways around them.',
      'Give a character strengths too. The mix of strong and struggling is what makes people care.',
    ],
    keyPoints: [
      'Flaw: an inner problem to overcome.',
      'Restriction: a limit they could break but will not.',
      'Limitation: an outside constraint to work around.',
      'Strengths and weaknesses together make a person.',
    ],
    example: 'The thief is proud (a flaw). She will not harm guards (a restriction). She cannot read the vault\'s written cipher (a limitation). The pride creates trouble, the restriction shapes her plans, and the limitation forces her to depend on someone else.',
    pitfalls: ['A flaw that never causes any trouble in the plot.', 'Calling something a flaw when it is really an outside limitation.'],
    sources: [L5],
    exercises: [
      {
        id: 'ex-flaws',
        title: 'Weakness and strength',
        fields: [
          { id: 'flaw', label: 'An inner flaw your character must face', bind: { kind: 'protagonist', key: 'Flaw', group: 'Stakes' } },
          { id: 'limit', label: 'An outside limitation they must work around', bind: { kind: 'protagonist', key: 'Limitation (outside their control)', group: 'Stakes' } },
          { id: 'fear', label: 'What are they most afraid of?', bind: { kind: 'protagonist', key: 'Fear', group: 'Stakes' } },
          { id: 'strength', label: 'What are they truly good at?', bind: { kind: 'protagonist', key: 'Strength', group: 'Stakes' } },
        ],
      },
    ],
  },
  {
    id: 'character-arcs',
    stage: 'character',
    title: 'Character arcs',
    minutes: 10,
    summary: 'An arc is the change a character goes through, and it can be a small, clear one.',
    idea: [
      'Sanderson describes an arc as movement along those three sliders. A character may become more relatable by facing a flaw, more capable by learning, or more proactive by taking charge.',
      'A common shape is this. A character believes something untrue. The plot tests the belief. By the end they see something truer. This is a useful pattern, not a rule.',
      'Not every character needs an arc. Some, like long-running series heroes, stay mostly the same, and the story changes around them.',
    ],
    keyPoints: [
      'An arc moves a character along one or more sliders.',
      'A common arc is from a false belief to a truer one.',
      'The plot should test the belief.',
      'Some characters can stay the same.',
    ],
    example: 'The thief believes she is safest alone. Each job shows her that help works better. At the vault she lets the crew carry a risk for her, and it saves them all. She ends believing in trust.',
    pitfalls: ['A sudden change with no scenes leading to it.', 'Giving every character a big arc, which leaves no room to breathe.'],
    sources: [L5, L6],
    exercises: [
      {
        id: 'ex-arc',
        title: 'Sketch one arc',
        intro: 'Write what you know. Leave the rest blank for later.',
        fields: [
          { id: 'ghost', label: 'What past event shaped them?', help: 'Keep it short. You can write the full story elsewhere.', bind: { kind: 'protagonist', key: 'Ghost / Wound', group: 'Arc' }, multiline: true },
          { id: 'lie', label: 'What untrue thing do they believe because of it?', bind: { kind: 'protagonist', key: 'Lie believed', group: 'Arc' }, multiline: true },
          { id: 'truth', label: 'What truer thing might they see by the end?', bind: { kind: 'protagonist', key: 'Truth learned', group: 'Arc' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'voice-and-viewpoint',
    stage: 'character',
    title: 'Voice and viewpoint',
    minutes: 10,
    summary: 'Decide who tells each scene and how each person sounds.',
    idea: [
      'Viewpoint is whose eyes the reader sees through. Sanderson advises new writers to start with one viewpoint, or a small few. Fewer is easier to control.',
      'Viewpoints in different places widen the story more than viewpoints in the same room. Think about what each one adds that the others cannot.',
      'Voice is how a character sounds. Sentence length, favourite words and rhythm all help readers tell people apart. A small quirk tied to who they are goes a long way.',
      'Tense and first versus third person are also choices you must make. These are general craft ideas rather than something I could tie to his notes, so pick whichever feels natural to you.',
    ],
    keyPoints: [
      'Fewer viewpoints are easier for a first book.',
      'Each viewpoint should add something new.',
      'Voice comes from rhythm, word choice and quirks.',
      'Pick a tense and person that feel natural, then stay consistent.',
    ],
    example: 'In a heist with a crew of five, the writer uses two viewpoints: the planner, who sees the whole puzzle, and the youngest crew member, who sees only the danger. One speaks in short, exact sentences. The other rambles when nervous.',
    pitfalls: ['Too many viewpoints too early.', 'Every character speaking in the same way.'],
    sources: [L6, BYU2020],
    exercises: [
      {
        id: 'ex-voice',
        title: 'Who tells it, and how do they sound?',
        fields: [
          { id: 'pov', label: 'Which one or two characters will you tell the story through?', multiline: true },
          { id: 'tense', label: 'Past or present tense, and first or third person?', placeholder: 'For example: past tense, third person close.' },
          { id: 'quirk', label: 'A speech habit or quirk for your main character', bind: { kind: 'protagonist', key: 'Voice / Quirk', group: 'Identity' } },
          { id: 'skills', label: 'What skills do they bring to the crew?', bind: { kind: 'protagonist', key: 'Skills', group: 'Identity' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'villain-mirror',
    stage: 'character',
    title: 'An opponent with their own reasons',
    minutes: 9,
    summary: 'A strong antagonist wants something real and often reflects your hero.',
    idea: [
      'This is a general craft idea rather than a specific lecture lesson, but it follows from Sanderson\'s point about motivation. An opponent needs clear wants, just like your hero.',
      'Ask what they believe they are doing right. People rarely see themselves as the villain. Their methods can be harsh, yet their reasons make sense to them.',
      'Giving them a trait in common with your hero, and a weakness the hero can use, makes the final clash feel personal.',
    ],
    keyPoints: [
      'Opponents need wants and reasons too.',
      'They think they are in the right.',
      'A shared trait with the hero makes the conflict personal.',
      'Give them a weakness the story can use.',
    ],
    example: 'The vault\'s owner wants to keep the city safe from a dangerous artefact, and she guards it ruthlessly. She and the thief both hate losing control. That shared trait is also her weak point.',
    pitfalls: ['An opponent who is cruel for no reason.', 'An opponent with no weakness at all.'],
    sources: [L5],
    appTip: { label: 'Link them on the relationship web', to: 'web' },
    exercises: [
      {
        id: 'ex-villain',
        title: 'Know the opposition',
        fields: [
          { id: 'want', label: 'What does the opponent want?', bind: { kind: 'antagonist', key: 'Want', group: 'Goal' }, multiline: true },
          { id: 'lie', label: 'What false belief justifies their actions?', bind: { kind: 'antagonist', key: 'Lie believed', group: 'Goal' }, multiline: true },
          { id: 'methods', label: 'How do they try to get it?', bind: { kind: 'antagonist', key: 'Methods', group: 'Goal' }, multiline: true },
          { id: 'shared', label: 'What trait do they share with your hero?', bind: { kind: 'antagonist', key: 'Shared trait with hero', group: 'Mirror' } },
          { id: 'weak', label: 'What is their weakness?', bind: { kind: 'antagonist', key: 'Weakness', group: 'Power' } },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- WORLD AND MAGIC
  {
    id: 'world-iceberg',
    stage: 'world',
    title: 'The worldbuilding iceberg',
    minutes: 8,
    summary: 'Most of your world stays hidden, and that is what makes it feel deep.',
    idea: [
      'Picture an iceberg. Readers see the tip. You know a lot more below the water, and they can sense it.',
      'Sanderson uses this to remind writers that you do not need to show everything you invented. Show what the story needs, and trust the rest to be felt.',
      'He also warns about worldbuilder\'s disease, where endless planning stops you from writing. Setting a deadline for your worldbuilding is a gentle way to avoid it.',
    ],
    keyPoints: [
      'Show only what the story needs.',
      'Hidden detail still gives a sense of depth.',
      'Endless world planning can replace writing, so set a limit.',
      'You can invent more as you write.',
    ],
    example: 'The writer knows the city has twelve guilds and a hundred festivals. The book mentions two guilds and one festival. Readers still feel the city is larger than the page.',
    pitfalls: ['Explaining everything you invented.', 'Spending months on maps and no pages on the story.'],
    sources: [L8, L9],
    exercises: [
      {
        id: 'ex-iceberg',
        title: 'Above and below the water',
        fields: [
          { id: 'tip', label: 'Name three things about your world that readers will definitely see.', multiline: true },
          { id: 'below', label: 'Name three things you know that will mostly stay hidden.', multiline: true },
          { id: 'stop', label: 'When will you stop worldbuilding and start drafting?', help: 'Pick a date or a goal.', placeholder: 'For example: when I have one page of notes per area.' },
        ],
      },
    ],
  },
  {
    id: 'physical-and-cultural',
    stage: 'world',
    title: 'Physical and cultural setting',
    minutes: 10,
    summary: 'Split your world into the land itself and the people living on it, then go deep on a few things.',
    idea: [
      'Sanderson splits setting into two parts. The physical part is land, weather, plants, animals and sky. The cultural part is government, religion, language, technology and customs.',
      'You cannot cover everything, so choose a few things to go deep on. The ones that touch your story directly are the best choice.',
      'A useful trick is to ask how one detail ripples outward. If the city floods each spring, what do people eat, build and fear?',
    ],
    keyPoints: [
      'Physical setting: land, weather, creatures, sky.',
      'Cultural setting: rules, beliefs, language, tools, customs.',
      'Pick a few things and go deep instead of wide.',
      'Follow each detail to its effects on daily life.',
    ],
    example: 'The city has a harbour fog that lasts for weeks (physical). Because of it, merchants sign contracts by touch and scent instead of sight (cultural). Now a thief who can read by touch has an edge.',
    pitfalls: ['A long list of facts that never affects any character.', 'Spreading thin across dozens of topics.'],
    sources: [L8],
    appTip: { label: 'Pin places on the maps', to: 'maps' },
    exercises: [
      {
        id: 'ex-setting',
        title: 'Three details that matter',
        fields: [
          { id: 'econ', label: 'How do people in the city earn a living?', bind: { kind: 'location', key: 'Economy', group: 'Society' }, multiline: true },
          { id: 'law', label: 'Who keeps order, and how fairly?', bind: { kind: 'location', key: 'Law', group: 'Society' }, multiline: true },
          { id: 'danger', label: 'What is dangerous about living here?', bind: { kind: 'location', key: 'Dangers', group: 'Society' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'setting-makes-conflict',
    stage: 'world',
    title: 'Let the setting cause trouble',
    minutes: 9,
    summary: 'Ask what problems your world creates, and you will find plot.',
    idea: [
      'A good setting does more than decorate. It pushes on the characters. Sanderson shows this by starting with a bold question about a world and working out how people would live and resist.',
      'Take a feature of your world and ask who it helps, who it hurts and who is angry about it. Each answer is a possible conflict.',
      'These conflicts then feed your plot. The obstacle at the vault can come from how your city really works.',
    ],
    keyPoints: [
      'Settings should push on characters.',
      'Ask who benefits and who suffers from each feature.',
      'Conflict from the world feels natural.',
      'Plot obstacles can come from society, not just villains.',
    ],
    example: 'In a city where every bell-tower marks guard shifts, a thief learns the bell schedule is the one thing the whole city obeys. The obstacle is not a villain. It is a timetable everyone follows.',
    pitfalls: ['A setting that never affects anyone.', 'Making the world cruel without asking why it works that way.'],
    sources: [L8, BYU2020],
    appTip: { label: 'Place trouble spots on the maps', to: 'maps' },
    exercises: [
      {
        id: 'ex-conflict',
        title: 'Find trouble in the world',
        fields: [
          { id: 'danger', label: 'What is a feature of your city that causes problems?', bind: { kind: 'location', key: 'Dangers', group: 'Society' }, multiline: true },
          { id: 'obstacle', label: 'How could that feature block the crew?', bind: { kind: 'plot', key: 'The obstacle', group: 'The plan' }, multiline: true },
          { id: 'wrong', label: 'What could go wrong because of it?', bind: { kind: 'plot', key: 'What could go wrong', group: 'The plan' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'magic-understanding-and-limits',
    stage: 'world',
    title: 'Magic: understanding and limits',
    minutes: 12,
    summary: 'Readers enjoy magic more when they know its rules, and the limits matter more than the powers.',
    idea: [
      'Sanderson\'s First Law says the better readers understand your magic, the more you can use it to solve problems in the story. If readers do not know the rules, magic should create wonder and trouble, not rescue the hero.',
      'His Second Law says limits, weaknesses and costs are usually more interesting than powers. A hero who can do anything has nothing to struggle against.',
      'So before deciding what your magic can do, decide what it cannot do, what it costs and what readers will learn about it early.',
    ],
    keyPoints: [
      'The more readers understand the rules, the more magic can solve problems.',
      'Mysterious magic should add wonder or trouble, not rescue people.',
      'Limits, costs and weaknesses make magic interesting.',
      'Plan what readers learn about the rules, and when.',
    ],
    example: 'In a story where magic comes from binding words, the reader learns early that a bound word fades in water. When the crew is soaked at the climax, the reader already knows why their trick fails, and cares.',
    pitfalls: ['A magic that fixes any problem the plot creates.', 'Surprise rules revealed only at the moment they are needed.'],
    sources: [L7, LAW1, LAW2],
    appTip: { label: 'Open the planning notes', to: 'planning' },
    exercises: [
      {
        id: 'ex-magic-rules',
        title: 'Rules, costs and limits',
        fields: [
          { id: 'how', label: 'In a sentence or two, how does your magic work?', bind: { kind: 'magic', key: 'How it works', group: 'Mechanics' }, multiline: true },
          { id: 'cost', label: 'What does using it cost the user?', bind: { kind: 'magic', key: 'Cost of magic', group: 'Limits' }, multiline: true },
          { id: 'limit', label: 'What is one thing it can never do?', bind: { kind: 'magic', key: 'Hard limit', group: 'Limits' }, multiline: true },
          { id: 'known', label: 'Which rules should readers know early?', bind: { kind: 'magic', key: 'Reader-known rules', group: 'Story' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'magic-depth-and-awesome',
    stage: 'world',
    title: 'Magic: go deeper before wider',
    minutes: 10,
    summary: 'Explore one idea thoroughly before adding new ones, and keep it exciting.',
    idea: [
      'Sanderson\'s Third Law says to expand what you already have before adding something new. Look at the effects of your magic on culture, jobs, laws and daily life.',
      'A few well-explored ideas feel richer than many shallow ones. Ask what your magic does to the world, and let the answers become scenes.',
      'The Coppermind fan wiki also lists a Zeroth Law: when the rules and your most exciting idea clash, favour what is awesome. I could not confirm this one on his own pages, so treat it as a friendly nudge.',
    ],
    keyPoints: [
      'Deepen what you have before adding more.',
      'Follow the magic into society, work and law.',
      'Tie the magic to the climax, not only the setup.',
      'If a rule kills your best idea, you may bend the rule.',
    ],
    example: 'If bound writing is the only magic, then forgers, clerks and scribes become powerful, and the city has laws about who may write. No second magic system is needed. The depth is already there.',
    pitfalls: ['Adding a new power every time the plot gets stuck.', 'Magic that has no effect on how ordinary people live.'],
    sources: [L7, LAW3, ZEROTH],
    exercises: [
      {
        id: 'ex-magic-depth',
        title: 'Ripples and the climax',
        fields: [
          { id: 'ripple', label: 'How has your magic changed society or daily life?', bind: { kind: 'magic', key: 'Ripple effects', group: 'Story' }, multiline: true },
          { id: 'weak', label: 'What is the magic\'s weakness?', bind: { kind: 'magic', key: 'Weakness', group: 'Limits' }, multiline: true },
          { id: 'climax', label: 'How might the magic matter at the climax?', bind: { kind: 'magic', key: 'Climax use', group: 'Story' }, multiline: true },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- PLOT
  {
    id: 'borrow-a-structure',
    stage: 'plot',
    title: 'Borrow a structure',
    minutes: 10,
    summary: 'Story shapes are scaffolds, and you can use a familiar one while making the story your own.',
    idea: [
      'Sanderson shares a few ways to shape a story, including three-act structure, the Hero\'s Journey and a circle of want, struggle and change. He treats them as flexible guides, not formulas.',
      'He compares it to being a chef and not only a cook. A cook follows a recipe. A chef understands why the recipe works, so can adapt it.',
      'You can borrow a shape you love, such as a heist, and shape it to your own world and cast.',
    ],
    keyPoints: [
      'Structures are scaffolds, not strict rules.',
      'Understand why a shape works so you can bend it.',
      'Borrowing a known shape is a safe place to start.',
      'Your characters and world make it yours.',
    ],
    example: 'A heist has natural stages: hear about the prize, recruit a crew, plan, attempt, face trouble, escape. The writer follows this scaffold and then fills it with a particular crew, city and magic.',
    pitfalls: ['Following the stages so closely that nothing surprises anyone.', 'Dropping a structure just because it feels limiting.'],
    sources: [L3, BYU2020],
    appTip: { label: 'Lay your stages out on the story board', to: 'story' },
    exercises: [
      {
        id: 'ex-structure',
        title: 'Sketch the bones',
        fields: [
          { id: 'prize', label: 'What is the prize?', bind: { kind: 'plot', key: 'The prize (X)', group: 'The plan' }, multiline: true },
          { id: 'mark', label: 'Who or what guards it?', bind: { kind: 'plot', key: 'The mark', group: 'The plan' } },
          { id: 'in', label: 'How might the crew get in?', bind: { kind: 'plot', key: 'The way in', group: 'The plan' }, multiline: true },
          { id: 'out', label: 'How might they get out?', bind: { kind: 'plot', key: 'The way out', group: 'The plan' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'two-heist-shapes',
    stage: 'plot',
    title: 'Two shapes of heist',
    minutes: 10,
    summary: 'Most heist stories either show a plan going wrong or hide the real plan until the end.',
    idea: [
      'Sanderson talks about heists among the plot shapes he loves. The two patterns below are explained as general craft, and I could not tie the split itself to a specific lecture, so treat it as a helpful sketch.',
      'In the plan-goes-wrong heist, readers see the plan, then watch it break and the crew improvise. The fun is in the scramble and the clever fixes.',
      'In the hidden-plan heist, readers see a plan that looks like it is failing. Later we learn the crew expected the trouble and planned for it. The fun is the reveal.',
      'You can blend them. Show part of the plan, break part of it, and keep one piece secret.',
    ],
    keyPoints: [
      'Plan goes wrong: show the plan, then break it.',
      'Hidden plan: conceal the real plan until the reveal.',
      'Both need clues planted fairly.',
      'A blend of the two is common.',
    ],
    example: 'In a ball heist, the crew shows us their plan to swap a necklace. A rival crew arrives and spoils it (plan goes wrong). Later we learn the thief had a second, secret plan the whole time (hidden plan).',
    pitfalls: ['A twist with no clues, which feels like cheating.', 'A broken plan the crew fixes by pure luck.'],
    sources: [L3, BYU2020],
    appTip: { label: 'Order your beats on the story board', to: 'story' },
    exercises: [
      {
        id: 'ex-heist-shape',
        title: 'Plan the surprise',
        fields: [
          { id: 'twist', label: 'Who else wants the prize, or what secret changes things?', bind: { kind: 'plot', key: 'The twist (who else wants X)', group: 'Execution' }, multiline: true },
          { id: 'wrong', label: 'What could go wrong?', bind: { kind: 'plot', key: 'What could go wrong', group: 'The plan' }, multiline: true },
          { id: 'sacrifice', label: 'What does the crew sacrifice?', bind: { kind: 'plot', key: 'The sacrifice', group: 'Execution' }, multiline: true },
          { id: 'win', label: 'How do they still win?', bind: { kind: 'plot', key: 'How they still win', group: 'Execution' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'try-fail-cycles',
    stage: 'plot',
    title: 'Try, fail, try again',
    minutes: 9,
    summary: 'Let characters fail in new ways before they win, and make every result raise the stakes.',
    idea: [
      'In a try-fail cycle, a character attempts their goal, fails, learns and tries again. Sanderson points out that each failure can reveal a weakness or add to the world.',
      'A simple tool is to decide how each attempt ends. Yes, but means they succeed, with a new problem. No, and means they fail, and it gets worse.',
      'Used together, these two moves keep a plot moving, because nothing is ever fully easy.',
    ],
    keyPoints: [
      'Each failure should teach something or raise the stakes.',
      'Yes, but: success with a complication.',
      'No, and: failure that makes things worse.',
      'Vary the moves so the pattern does not feel mechanical.',
    ],
    example: 'The thief tries to pick the vault lock. Yes, but: it opens, and a silent alarm trips. She runs and tries the back door. No, and: it is bricked up, and now guards are coming from both sides.',
    pitfalls: ['Failures that change nothing.', 'Every attempt ending the same way.'],
    sources: [L3],
    exercises: [
      {
        id: 'ex-tryfail',
        title: 'Three attempts',
        fields: [
          { id: 'try1', label: 'First attempt: what happens, and is it yes-but or no-and?', multiline: true },
          { id: 'try2', label: 'Second attempt: what changes?', multiline: true },
          { id: 'try3', label: 'Third attempt: how do they finally get through?', multiline: true },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- SCENES AND PROSE
  {
    id: 'concrete-details',
    stage: 'scenes',
    title: 'Concrete details',
    minutes: 8,
    summary: 'Specific sights, sounds and smells pull readers into a scene better than general statements.',
    idea: [
      'Sanderson uses a picture he calls the pyramid of abstraction. At the top are broad statements. At the bottom are concrete, sensory details.',
      'Writing near the bottom grounds the reader. Instead of saying the alley was grim, show the dripping gutter and the smell of old fish.',
      'You do not need to do this everywhere. Use it at the moments you want readers to feel.',
    ],
    keyPoints: [
      'Abstract is broad. Concrete is specific and sensory.',
      'Move important moments toward the concrete.',
      'Use sights, sounds, smells, touch and taste.',
      'You can leave quieter moments more general.',
    ],
    example: 'Instead of The docks were dirty, the writer shows rope fibres slick with tar, gulls fighting over a split crate, and the sour smell of low tide.',
    pitfalls: ['Piling on detail until the story stalls.', 'Only describing what people see, and ignoring other senses.'],
    sources: [L8],
    appTip: { label: 'Collect mood images', to: 'moods' },
    exercises: [
      {
        id: 'ex-sensory',
        title: 'Sense the city',
        fields: [
          { id: 'sights', label: 'Two or three things you see', bind: { kind: 'location', key: 'Sights', group: 'Sensory' }, multiline: true },
          { id: 'sounds', label: 'Two or three things you hear', bind: { kind: 'location', key: 'Sounds', group: 'Sensory' }, multiline: true },
          { id: 'smells', label: 'Two or three things you smell', bind: { kind: 'location', key: 'Smells', group: 'Sensory' }, multiline: true },
        ],
      },
    ],
  },
  {
    id: 'weave-in-the-world',
    stage: 'scenes',
    title: 'Weave the world into action',
    minutes: 8,
    summary: 'Share information while something is happening, so readers absorb it without noticing.',
    idea: [
      'Sanderson says exposition works best when it is blended into action and dialogue, rather than dropped in a block.',
      'Give readers a reason to want the fact. If a character needs to cross the harbour and the tide matters, the tide lesson feels useful, not like homework.',
      'You can also let readers piece things together slowly. They enjoy working out a world from small clues.',
    ],
    keyPoints: [
      'Blend information into action and dialogue.',
      'Share a fact when readers need it.',
      'Small clues let readers work the world out.',
      'Keep long explanations out of tense moments.',
    ],
    example: 'Instead of a paragraph about how binding magic fades, a nervous crew member snaps that the wet cipher is useless, and the thief shrugs it off with a sharp reply. The rule arrives inside the argument.',
    pitfalls: ['Stopping the action for a history lesson.', 'Characters telling each other things they already know.'],
    sources: [L4, L9],
    exercises: [
      {
        id: 'ex-weave',
        title: 'Hide the lesson',
        fields: [
          { id: 'fact', label: 'Pick one fact readers must learn about your world or magic.', multiline: true },
          { id: 'moment', label: 'In what action or argument could a character reveal it naturally?', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'build-a-scene',
    stage: 'scenes',
    title: 'Building one scene',
    minutes: 9,
    summary: 'Give each scene a purpose, a character who wants something and a change by the end.',
    idea: [
      'This lesson is a general craft idea, but it grows from Sanderson\'s promise, progress and payoff. Each scene should move the story forward a little.',
      'A simple recipe is this. Someone wants something in the scene. Something stands in the way. By the end, things have changed, even slightly.',
      'It also helps to know what a scene is for, whether that is progress, a reveal or a relationship shift, and to know who is in it and what they want.',
    ],
    keyPoints: [
      'Each scene should have a purpose.',
      'Someone wants something and meets an obstacle.',
      'Things should be different by the end.',
      'Every character in the scene has their own want.',
    ],
    example: 'In the planning-room scene, the thief wants the crew to agree to her plan. The planner objects. By the end, they agree on a changed plan, and the thief has promised something she dreads.',
    pitfalls: ['A scene where nothing changes.', 'Characters with no wants beyond answering questions.'],
    sources: [L2, L4],
    exercises: [
      {
        id: 'ex-scene',
        title: 'Plan one supporting character in one scene',
        fields: [
          { id: 'job', label: 'What job does this supporting character do in the plot?', bind: { kind: 'character', key: 'Plot job', group: 'Function' }, multiline: true },
          { id: 'want', label: 'What do they want in the scene?', bind: { kind: 'character', key: 'Want', group: 'Quick' } },
          { id: 'fear', label: 'What are they afraid of?', bind: { kind: 'character', key: 'Fear', group: 'Quick' } },
          { id: 'secret', label: 'What secret might they be hiding?', bind: { kind: 'character', key: 'Secret', group: 'Function' } },
          { id: 'change', label: 'What is different by the end of the scene?', multiline: true },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------- FINISHING
  {
    id: 'feedback-and-groups',
    stage: 'habits',
    title: 'Feedback and writing groups',
    minutes: 8,
    summary: 'Feedback is useful when the timing and the group fit how you write.',
    idea: [
      'Sanderson notes that feedback can derail discovery writers if it arrives too early. Sharing a half-formed idea can make it collapse.',
      'Groups work best when everyone agrees what kind of feedback they want. Say whether you want help with plot, character or sentences.',
      'When you receive feedback, listen first. You do not need to act on every comment. You choose what to use.',
    ],
    keyPoints: [
      'Early feedback can disturb a story still taking shape.',
      'Agree what kind of feedback you want.',
      'Listen first, decide afterward.',
      'You choose what to use.',
    ],
    example: 'The writer finishes a rough first draft, then asks two friends one question each: Where did you get bored, and which character did you love? She ignores comments about commas until later.',
    pitfalls: ['Sharing too early, then losing heart.', 'Changing the story to please every reader.'],
    sources: [L1, WRITING_ADVICE],
    exercises: [
      {
        id: 'ex-feedback',
        title: 'Plan your feedback',
        fields: [
          { id: 'when', label: 'When will you first share your writing?', placeholder: 'For example: after the first draft is done.' },
          { id: 'who', label: 'Who could read it, and what would you ask them?', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'revise-in-passes',
    stage: 'habits',
    title: 'Revise in passes',
    minutes: 8,
    summary: 'Fix one thing at a time, so revision feels light instead of overwhelming.',
    idea: [
      'Sanderson describes revising in separate passes, each focused on one thing, such as plot consistency, character arcs or prose.',
      'Looking for everything at once is what makes revision feel huge. One question at a time makes it calm.',
      'Discovery writers can also leave things like foreshadowing for revision. You do not have to get it all right in the first draft.',
    ],
    keyPoints: [
      'One focus per pass.',
      'Start with the big things, such as plot and arcs.',
      'Leave sentence polish for last.',
      'Foreshadowing can be added afterward.',
    ],
    example: 'The writer does a first pass to check the vault plan makes sense, a second to check the crew each have an arc, a third to plant clues for the twist, and a last one for sentences.',
    pitfalls: ['Polishing sentences in a chapter you may cut.', 'Trying to fix everything in one read.'],
    sources: [L9, L4],
    exercises: [
      {
        id: 'ex-passes',
        title: 'Choose your passes',
        fields: [
          { id: 'first', label: 'What will your first revision pass look at?', placeholder: 'For example: does the plan make sense?' },
          { id: 'later', label: 'What can wait until a later pass?', multiline: true },
        ],
      },
    ],
  },
  {
    id: 'finish-the-draft',
    stage: 'habits',
    title: 'Finish the first draft',
    minutes: 9,
    summary: 'Small, steady habits get a book finished more reliably than bursts of inspiration.',
    idea: [
      'This lesson is general craft advice, in the spirit of Sanderson\'s view that finishing teaches you most. A small, steady habit beats a huge, rare effort.',
      'Choose an amount you can do even on a bad day, and put it somewhere you will see. A modest amount you repeat is better than a big goal you drop.',
      'When you get stuck, skip ahead or write a placeholder and keep going. You can fix it in revision.',
    ],
    keyPoints: [
      'A small daily habit beats rare big efforts.',
      'Choose a target you can hit on a bad day.',
      'Skip or mark gaps rather than stopping.',
      'A finished rough draft is the goal.',
    ],
    example: 'The writer commits to one scene a day, or twenty minutes. When she cannot work out the vault door, she writes the door opens somehow and moves on to the escape.',
    pitfalls: ['Setting a target so large that missing it feels like failing.', 'Rewriting chapter one over and over instead of moving forward.'],
    sources: [L1, WRITING_ADVICE],
    exercises: [
      {
        id: 'ex-habit',
        title: 'Your small habit',
        fields: [
          { id: 'amount', label: 'What small amount can you do even on a hard day?', placeholder: 'For example: ten minutes or one scene.' },
          { id: 'when', label: 'When and where will you do it?', placeholder: 'For example: after breakfast at the kitchen table.' },
          { id: 'stuck', label: 'What will you do when you get stuck?', multiline: true },
        ],
      },
    ],
  },
];
