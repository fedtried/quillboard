<p align="center"><img src="docs/icon.png" width="128" alt=""></p>

<h1 align="center">Quillboard</h1>

<p align="center">A desktop app for writing a novel, from the first messy notes to a finished ebook.</p>

![The writing view, with chapters on the left](docs/writing.png)

I wanted to write a book and didn't want to pay a monthly fee to plan it. Most of the good tools put the planning side behind a subscription and keep your work on their servers. Quillboard keeps everything on your own machine, and nothing is locked.

It leans towards fantasy, because that's what I'm writing, but most of it works for any kind of fiction.

## What it does

**Writing.** Chapters with front and back matter, drag to reorder, autosave, word goals, find and replace. The contents page builds itself and estimates reading time.

**Planning.** Boards of notes for characters, places, magic, plot and scenes. There are 17 templates, and every field has a short hint, so you're never staring at a box called "Type" wondering what it wants.

**Seeing it.** A relationship web for the cast, a story board for the plot, maps you can draw on and pin, and mood boards for pictures and colours.

**Learning.** A guide with 24 short lessons on plot, character, worldbuilding and magic. Each one ends with a few questions, and most answers go straight into your notes.

**Getting it out.** EPUB, Word, Markdown, and a print layout you can save as a PDF.

| | |
|---|---|
| ![Character notes with hints](docs/planning.png) | ![Relationship web](docs/relationships.png) |
| Every field explains itself | See who loves, owes and betrays whom |
| ![Story board](docs/story-board.png) | ![A hand-drawn map with pins](docs/map.jpg) |
| Move your plot around | Sketch the world and pin your notes to it |

## Install it

For anyone who just wants to write. It works on any Mac running macOS 13 or newer.

1. Download **Quillboard.dmg** from the [latest release](https://github.com/fedtried/quillboard/releases/latest).
2. Open it and drag Quillboard onto the Applications folder.
3. Open Quillboard from Applications.

**The first time, your Mac will say it can't check the app.** Apple charges a yearly fee to skip that message, and I haven't paid it. To get past it:

1. Click **Done** on the message, not Move to Bin.
2. Open **System Settings**, then **Privacy & Security**.
3. Scroll down to the line about Quillboard and click **Open Anyway**.

You only do that once.

**Updates.** Click **Updates** on the bookshelf. It shows what's new and installs it. Your books aren't part of the app's files, so an update can't replace them, and a copy of each one is saved first anyway.

**Want a look around first?** Download the [sample book](examples/the-glass-orchard.json) and choose **Import backup** on the bookshelf. It's a small made-up story with characters, a map and a story board.

## Where your writing goes

It stays inside the app, on your computer. There's no account, and nothing is uploaded. The app only goes online when you click Updates.

**Do set up a backup folder.** Click **Backups** on the bookshelf and pick one, ideally a folder that syncs to the cloud. Every change is copied there within seconds, along with a snapshot for each of the last 30 days you worked and a readable Markdown copy of each chapter and note. If your computer dies, that folder is your book.

## Work on it

For anyone who wants to change the code. You need [Node](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/fedtried/quillboard.git
cd quillboard
npm install
npm run dev
```

Then open http://localhost:5178 in Chrome or Edge.

| Command | What it does |
|---|---|
| `npm run dev` | Runs it in the browser and reloads as you edit |
| `npm run desktop` | Runs it as a desktop app, with its own test storage |
| `npm run app` | Builds the Mac app from your copy and installs it |
| `npm run package` | Makes the download and update files in `release/` |

The browser, the test app and the installed app each keep their own books, so you can't break real ones while you're working. If you installed with `npm run app`, the Updates button pulls the latest code with git and rebuilds it.

[CONTRIBUTING.md](CONTRIBUTING.md) has the few rules that matter. Ideas and bug reports are just as welcome as code.

## Finding your way around the code

```
src/
  data/         types, database, templates, backups
  shell/        layout, search, trash
  bookshelf/    the list of books
  manuscript/   the editor
  planning/     boards and notes
  visual/       relationship web, story board, maps, mood boards
  guide/        lessons
  export/       EPUB, Word, print, Markdown
  ui/           shared bits
desktop/        the Mac app: window, updates, packaging
```

It's React and TypeScript, with TipTap for the editor, Dexie over IndexedDB for storage, and Electron for the app.

If you change the database, add a new version in `src/data/db.ts` and leave the old ones alone. People's books are in there.

`npm run test:export` makes a test EPUB and Word file and checks them, which is worth running after touching the export code.

## Rough edges

- One computer at a time. There's no sync and no phone version.
- The download is Mac only for now. It's built on Electron, so Windows and Linux should be possible if someone wants to take that on.
- It's a big download, because it carries its own browser engine.
- I haven't put the EPUB output through a validator yet, so check it on a real reader before you publish anything.

## Other tools worth a look

If Quillboard isn't your thing, [Manuskript](https://www.theologeek.ch/manuskript/), [novelWriter](https://novelwriter.io/), [bibisco](https://bibisco.com/) and [Quoll Writer](https://quollwriter.com/) are all open source and have been around much longer.

## Credits

The Guide's lessons are based on Brandon Sanderson's free writing lectures and essays. They're summaries, and each one links to its source. Go and watch the originals, they're very good. This project isn't connected to him.

The fonts are [Inter](https://rsms.me/inter/) and [Crimson Pro](https://github.com/Fonthausen/CrimsonPro), both under the SIL Open Font License.

## Licence

[MIT](LICENSE). Use it, change it, share it. Whatever you write in it is yours.
