# Quillboard

A desktop app for writing a novel, from the first messy notes to a finished ebook.

I wanted to write a book and didn't want to pay a monthly fee to plan it. Most of the good tools put the planning side behind a subscription and keep your work on their servers. Quillboard keeps everything on your own machine, and nothing is locked.

It leans towards fantasy, because that's what I'm writing, but most of it works for any kind of fiction.

## What it does

**Writing.** Chapters with front and back matter, drag to reorder, autosave, word goals, find and replace. The contents page builds itself and estimates reading time.

**Planning.** Boards of notes for characters, places, magic, plot and scenes. There are 17 templates, and every field has a short hint, so you're never staring at a box called "Type" wondering what it wants.

**Seeing it.** A relationship web for the cast, a story board for the plot, maps you can draw on and pin, and mood boards for pictures and colours.

**Learning.** A guide with 24 short lessons on plot, character, worldbuilding and magic. Each one ends with a few questions, and most answers go straight into your notes.

**Getting it out.** EPUB, Word, Markdown, and a print layout you can save as a PDF.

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

Run the same command again whenever you change the code. Don't run the dev server and the app at the same time, since they share a port.

## Where your writing goes

Into Chrome's local storage on your computer. There's no account and no server.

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

`npx tsx scripts/export-smoke.mts` makes a test EPUB and Word file, which is handy after touching the export code.

## Rough edges

- One computer at a time. There's no sync and no phone version.
- The app wrapper is Mac only. The web version should run anywhere Chrome does.
- I haven't put the EPUB output through a validator yet, so check it on a real reader before you publish anything.

## Credits

The Guide draws on Brandon Sanderson's free writing lectures and his essays on magic systems. The lessons are summaries, and each one links to its source. Go and watch the originals, they're very good. The character templates use K.M. Weiland's approach to character arcs. This project isn't connected to either of them.
