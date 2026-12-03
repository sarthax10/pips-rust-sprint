# Contributing to Pip’s Rust Sprint

Thanks for helping Pip and Pinch! 🦀 Every fix helps the next person learning Rust.

## Good first contributions
- **Fix a typo or a broken link** in a chapter or resource.
- **Suggest a better resource** for a concept: a clearer article, video or exercise.
- **Propose a quest**: a small project that practises one chapter.
- **Improve a quiz question** in `src/book-quiz.js`. The first option is always the right one; the app shuffles them.
- **Report a bug**: say what you did, what you expected, and what happened (a screenshot helps).

## Running it locally
```powershell
npm install
rustup component add rust-docs
npm run dev
```

## Where things live
- Chapters, concepts, quests, rooms and drawings: `src/guide.html`
- The Rust Book reader: `src/book.js`, `src/book.css`
- Pip's Notes: `src/notes/app.js`, `src/notes/notes.css`, `electron/notes-store.js`
- Windows, shortcuts and file access: `electron/main.js`, `electron/preload.js`

Don't edit the generated files (`src/index.html`, `src/book-data.js`, `src/notes.bundle.js`, `src/notes.css`, `src/fonts/`): `npm run build` recreates them.

## Style
- Keep the voice friendly and plain, as if Pip were explaining it to a friend.
- Keep it offline-friendly: no trackers, no accounts, nothing sent anywhere.
- Screenshots in PRs that change how something looks are very welcome.

## Releasing (maintainers)
1. Bump `version` in `package.json`.
2. `npm run release` writes `dist/Pips-Rust-Sprint-<version>-win-x64.zip`.
3. Tag `v<version>`, push, and attach the zip (plus `src/guide.html` as `pips-rust-sprint-web.html`) to a GitHub release.
