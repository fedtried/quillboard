# Contributing

Thanks for having a look. Bug reports, ideas and pull requests are all welcome, and you don't need to be a developer to help. If you write and something about the app annoys you, that's useful to know.

## Reporting something

Open an issue and say what you were doing and what happened. **Please don't attach your real backup file**, because it contains your whole book. If you need to share an example, use the sample book in `examples/`.

## Changing the code

```bash
npm install
npm run dev
```

Click **Import backup** on the bookshelf and choose `examples/the-glass-orchard.json` to get a book to play with.

Before you open a pull request:

```bash
npm run lint
npm run build
npm run test:export
```

Lint prints some warnings that were there already. Errors need fixing.

For anything big, open an issue first so we can talk about it before you spend a weekend on it.

## Things to be careful with

People keep whole novels in this app, so a few rules matter more than the rest:

- **Database changes only go forward.** Add a new version in `src/data/db.ts`. Never edit an old one.
- **New tables need backing up.** Add them to export, import, delete and the folder backup, all in `src/data/`.
- **Don't change port 5178.** The browser ties saved books to the address.
- **No outside requests.** Fonts, icons and scripts ship with the app.
