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

## Try it with a sample book

Import `examples/the-glass-orchard.json` from the bookshelf. It's a small made-up story with characters, a map and a story board, so you can poke around before starting your own.

## Running it

You need Node 22 or newer, and Chrome.

```bash
npm install
npm run dev
```

Then open http://localhost:5178.

### As a Mac app

```bash
npm run app
```

This builds `Quillboard.app` and puts it in Applications. It starts its own small local server and opens in a Chrome window, so there's no terminal to keep open. It uses the Python that comes with Apple's command line tools. If you don't have those, run `xcode-select --install`.

### Updating

Click **Updates** on the bookshelf. If there's a new version it shows you what changed, downloads it with `git`, builds it and reopens. Keep the folder you cloned, because that's where updates are built.

Your books aren't part of the app's files, so updating doesn't touch them. A copy of every book is still saved to `~/Library/Application Support/Quillboard/before-update` first, and nothing is installed if that fails. If a new version doesn't build, you stay on the one you have.

The app only goes online when you click that button.

### Changing the code

Run `npm run app` again after you change something. Don't run the dev server and the app at the same time, since they share a port.

## Where your writing goes

Into Chrome's local storage on your computer. There's no account, and nothing is uploaded.

Two things follow from that:

- **Don't change the port.** Browsers store data per address, so a different port means an empty bookshelf. Your books would still be there at the old one.
- **Set up a backup folder.** Clearing Chrome's site data deletes your books. Click Backups on the bookshelf and pick a folder, ideally one that syncs to the cloud. Every change is copied there within seconds, along with a snapshot for each of the last 30 days you worked and a readable Markdown copy of each chapter and note.

Folder backups need Chrome or Edge. Other browsers can still export a backup file by hand.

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
desktop/        the Mac app wrapper
```

It's React and TypeScript, with TipTap for the editor and Dexie over IndexedDB for storage.

If you change the database, add a new version in `src/data/db.ts` and leave the old ones alone. People's books are in there.

`npm run test:export` makes a test EPUB and Word file and checks them, which is worth running after touching the export code.

## Rough edges

- One computer at a time. There's no sync and no phone version.
- The app wrapper is Mac only. The web version should run anywhere Chrome does.
- I haven't put the EPUB output through a validator yet, so check it on a real reader before you publish anything.

## Other tools worth a look

If Quillboard isn't your thing, [Manuskript](https://www.theologeek.ch/manuskript/), [novelWriter](https://novelwriter.io/), [bibisco](https://bibisco.com/) and [Quoll Writer](https://quollwriter.com/) are all open source and have been around much longer.

## Contributing

Ideas, bug reports and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The Guide's lessons are based on Brandon Sanderson's free writing lectures and essays. They're summaries, and each one links to its source. Go and watch the originals, they're very good. This project isn't connected to him.

The fonts are [Inter](https://rsms.me/inter/) and [Crimson Pro](https://github.com/Fonthausen/CrimsonPro), both under the SIL Open Font License.

## Licence

[MIT](LICENSE). Use it, change it, share it. Whatever you write in it is yours.
