# Contributing

Thanks for having a look. Bug reports, ideas and pull requests are all welcome, and you don't need to be a developer to help. If you write and something about the app annoys you, that's useful to know.

## Reporting something

Open an issue and say what you were doing and what happened. **Please don't attach your real backup file**, because it contains your whole book. If you need to share an example, use the sample book in `examples/`.

## Changing the code

```bash
npm install
npm run dev
```

If you're changing the desktop app itself, use `npm run desktop`.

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
- **Don't change the app's address.** `app://quillboard` in `desktop/main.cjs` is where saved books belong. A new address means an empty bookshelf. The same goes for port 5178 in the browser.
- **No outside requests.** Fonts, icons and scripts ship with the app.

## Making a release

1. Change `version` in `package.json` and commit it.
2. If the site now needs something new from `desktop/`, raise `SHELL` in `desktop/updates.cjs`. Older apps will then ask people to download it again.
3. Run `npm run package`.
4. Make a GitHub release tagged `v` plus the version, and attach both files from `release/`. Write the notes as a bullet list, because the Updates button shows them.

### Signing

`npm run package` signs the app and sends it to Apple to be scanned if the Mac has a Developer ID certificate. Without one it still works, but people see a warning the first time they open the app.

To set it up once, with a paid Apple developer account:

1. In Xcode, open Settings, then Accounts, then Manage Certificates. Click + and choose **Developer ID Application**.
2. Make an app-specific password at [account.apple.com](https://account.apple.com).
3. Run `xcrun notarytool store-credentials quillboard` and answer the questions. Press Return at the first one to use a password.
