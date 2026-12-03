<div align="center">

<img src="docs/images/logo.svg" width="128" alt="Pip, a little marshmallow-shaped hatchling, peeking over the logo tile">

# Pip’s Rust Sprint

### *A field guide for learning Rust, with snacks.*

From your first `cargo new` to async servers, macros and `unsafe`:<br>
29 chapters · 181 concepts · 32 quests · 3 bosses · the whole Rust Book with runnable code and quizzes · a notes app that pops out next to your editor.

[![Download for Windows](https://img.shields.io/badge/Download-Windows%20x64-E8957A?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/sarthax10/pips-rust-sprint/releases/latest)
[![Latest release](https://img.shields.io/github/v/release/sarthax10/pips-rust-sprint?style=for-the-badge&color=E7C66E&label=release)](https://github.com/sarthax10/pips-rust-sprint/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-8FB7A8?style=for-the-badge)](LICENSE)

<img src="docs/images/home.png" width="860" alt="The Lobby: Pip at a laptop with sticky notes saying fn main(), cargo run and 0 errors, next to Pinch the crab">

</div>

---

## 👋 Meet Pip and Pinch

**Pip** is a small, nervous hatchling who has decided to learn Rust. **Pinch** is the crab who has already been through it and keeps leaving notes on the walls.

You follow them through a building where every chapter is a **room** with its own colours, fonts and drawing: the Lost & Found for ownership, the Library for the Rust Book, and so on. Tick off concepts as you learn them, ship a small project after every chapter, beat the bosses, and climb from **Hatchling** to **Ferrous Legend**.

> **🧠 Brain power**
> Why a game? Rust has a famously steep start. Small wins every day (a ticked box, a few XP, a streak) keep you coming back long enough for the borrow checker to start making sense.

---

## ⬇️ Download

1. Go to the **[latest release](https://github.com/sarthax10/pips-rust-sprint/releases/latest)**.
2. Download **`Pips-Rust-Sprint-…-win-x64.zip`**.
3. Unzip it anywhere (for example `Documents\Pip's Rust Sprint`) and double-click **`Pip's Rust Sprint.exe`**.

Nothing to install, and it works offline.

> **⚠️ Watch it!**
> The app isn't code-signed, so Windows SmartScreen may say *“Windows protected your PC”*. Click **More info → Run anyway**. If you'd rather not, [build it yourself](#-build-it-yourself) from this source: it takes about a minute.

**No Windows?** The release also has **`pips-rust-sprint-web.html`**. It's the field guide as a single page that opens in any browser and saves progress in that browser. It doesn't include the Rust Book reader or the notes app.

---

## 🗺️ What’s inside

<table>
<tr>
<td width="50%" valign="top">

### The Sprint
- **A 26-week plan** through *Base Camp*, *Beginner*, *Intermediate* and *Advanced*: setup, Cargo, ownership, traits, lifetimes, iterators, smart pointers, concurrency, async, macros, `unsafe`, atomics, performance…
- **181 concepts**, each with a short explanation and a checkbox worth XP.
- **“Where to learn it”**: the best chapter, article, video and exercise for each topic, including the matching Rust Book pages.
- **Quests**: a small project to build after every chapter.
- **3 boss fights**: bigger projects that pull everything together.
- **Ranks, XP, streaks and a trophy shelf.**

</td>
<td width="50%" valign="top">

<img src="docs/images/room.png" alt="Room 104, Lost & Found: lockers labelled s1 and s2, a key, Pinch and Pip, above the Ownership chapter">

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/images/book.png" alt="The Rust Book chapter 'What is Ownership?' shown in the app's own style with a drop cap and an on-this-page list">

</td>
<td width="50%" valign="top">

### The whole Rust Book, in Pip's style
- All **111 pages** of *The Rust Programming Language*, built from your local `rustup` docs.
- Every chapter is read in the room it belongs to.
- Code blocks with **Run** (opens the Rust Playground) and **Copy** buttons.
- Search across the whole Book, read-time estimates, and **+XP for each page you finish**.
- Pinch and Pip stand in for Ferris on the “this code doesn't compile” notes.
- **Run any listing on the page**, or ✎ edit it first and run your version. When it doesn't compile, one click shows the compiler's own explanation of the error.
- **A “Check yourself” quiz** at the end of every chapter (+15 XP).
- **Highlights and margin notes** in four colours, collected on the contents page.
- **Reading settings:** text size, width, spacing, font, paper (Room, Light, Sepia, Night), focus mode and read-aloud. The Book **remembers where you stopped** on every page.

</td>
</tr>
</table>

### 🧪 Learn by doing, right on the page

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/run-code.png" alt="A listing marked Won't compile, run inside the app: the error E0382 'borrow of moved value', with a button asking what E0382 means"><br><b>Run it, break it, read the error.</b> Code runs on the official Rust Playground, or with your own <code>rustc</code> when you're offline.</td>
<td width="50%" valign="top"><img src="docs/images/quiz.png" alt="Check yourself, Chapter 4: three multiple-choice questions, one answered correctly with an explanation and one marked Not quite"><br><b>Three quick questions per chapter.</b> Get one wrong and you get a hint to try again; get all three right for +15 XP.</td>
</tr>
</table>

<img src="docs/images/reading-settings.png" alt="The reading toolbar (Display, Listen, Focus, Highlights, Keys) with the Display settings open, and a sentence highlighted in green">

### 📝 Pip’s Notes: read, code and take notes at the same time

<img src="docs/images/docked.png" alt="The Rust Book page on References and Borrowing with Pip's Notes docked on the right, showing the welcome note">

Click **Notes** (or press **Ctrl+Shift+N**) and a notes app slides in beside what you're reading. Press **⧉** and it **pops out into its own window** that you can pin on top of VS Code, make see-through, and summon from anywhere with **Ctrl+Alt+N**.

<img src="docs/images/notes-window.png" alt="Pip's Notes in its own window: notebooks, a pastel card grid of notes, and the editor in split view with Markdown on the left and the preview on the right">

| | |
|---|---|
| **Plain Markdown files** | Notes live in `Documents\Pip's Rust Notes`. Each notebook is a folder and each note is a `.md` file. Open them in VS Code, Obsidian or Git. Edits made elsewhere show up live. |
| **A proper editor** | CodeMirror 6 with live styling, Rust syntax colours, Write / Split / Read views, outline, focus mode, image paste. |
| **`/` command menu** | Code blocks, tables, to-dos, and Head First-style callouts (*Brain power*, *Watch it!*, *The compiler says*). |
| **Clip to notes** | Select text in the guide or the Book and press **Clip**. The quote lands in your note with a link back to the page. |
| **Link the page** | **Ctrl+Shift+L** drops in a link to whatever you're reading. Click it later to jump straight back. |
| **Templates** | Chapter notes, compiler-error log, concept card (“explain it like you're teaching it”), daily log, project quest. |
| **Flashcards** | Any line written as `question :: answer` becomes a card. **Review** uses spaced repetition (Again / Hard / Good / Easy). |
| **Linked notes** | `[[Note title]]` links with autocomplete, backlinks, and links that update when you rename a note. |
| **Organised** | Notebooks, tags, pins, colour labels, search, a **Ctrl+P** quick switcher, and a Trash you can restore from. |

---

## 🎮 How to use it

1. **Start at Base Camp.** Install Rust with `rustup` and set up VS Code with `rust-analyzer`. The first chapter walks you through it.
2. **One chapter a week** (more if you're quick). Read the concepts, follow the links in *Where to learn it*, and tick each concept off when you could explain it to a friend.
3. **Ship the quest** at the end of the chapter. Real code is where it sticks.
4. **Keep notes as you go.** Make a *Compiler error log* note every time `rustc` surprises you, and turn the lesson into a flashcard.
5. **Review your cards** for a couple of minutes a day. The app tells you how many are due.

### Keyboard shortcuts

| Keys | What it does |
|---|---|
| `←` `→` | Previous / next page in the Book |
| `T` · `F` · `L` | Reading settings · focus mode · read aloud |
| `1`–`4` | Highlight the selected text in that colour |
| `Ctrl+Enter` | Run the code you're editing |
| `?` | All the Book's shortcuts |
| `Ctrl+Shift+N` | Show or hide the notes beside the guide |
| `Ctrl+Alt+N` | Show or hide the notes **window**, from any app |
| `Ctrl+N` | New note |
| `Ctrl+P` | Jump to a note |
| `Ctrl+/` | Cycle Write → Split → Read |
| `Ctrl+Shift+L` | Link the page you're reading |
| `Ctrl+Shift+R` | Review flashcards (`Space` shows the answer, `1`–`4` grade it) |
| `Ctrl+.` | Focus mode |
| `Ctrl+Shift+P` | Pin the notes window on top |

---

## ❓ There are no dumb questions

**Q: I've never programmed before. Is this for me?**
A: It's written for people who know a little of *some* language. If Rust is your first one, go slower: take two weeks per chapter and lean on the Rust Book pages.

**Q: Where is my progress saved?**
A: On your computer only. Progress and settings are in the app's data folder, and notes are in `Documents\Pip's Rust Notes`. There are no accounts and nothing is sent anywhere.

**Q: Does it replace the Rust Book?**
A: No, it *contains* it. The Sprint is the map, quests and motivation; the Book is the textbook, and you read it inside the same app.

**Q: Mac or Linux?**
A: The code is Electron, so it should build there with small changes, but only Windows is packaged and tested so far. PRs welcome!

---

## 🔧 Build it yourself

You need **Node.js 20+** and **Rust installed with rustup**. The Rust Book is taken from your local Rust docs.

```powershell
git clone https://github.com/sarthax10/pips-rust-sprint.git
cd pips-rust-sprint
npm install
rustup component add rust-docs   # only if your Rust install doesn't have the docs yet
npm run dev                      # build and open the app
```

| Script | What it does |
|---|---|
| `npm run build` | Copies the fonts, extracts the Rust Book, bundles the notes editor, and writes `src/index.html` |
| `npm start` | Opens the app without rebuilding |
| `npm run dev` | `build` + `start` |
| `npm run package` | Builds `dist/Pip's Rust Sprint-win32-x64/` |
| `npm run release` | `package` + a zip ready to attach to a GitHub release |

### Project layout

```
pips-rust-sprint/
├── electron/            the desktop shell (main process)
│   ├── main.js          windows, pin/opacity, global shortcut, IPC
│   ├── preload.js       the small, safe API the pages can call (window.pipWindow)
│   └── notes-store.js   reads and writes notes as Markdown files
├── src/                 everything you see
│   ├── guide.html       the field guide: chapters, concepts, quests, rooms, art
│   ├── book.js/.css     the Rust Book reader
│   ├── reader.js/.css   reading settings, highlights, run code, read-aloud
│   ├── book-quiz.js     the end-of-chapter quizzes
│   ├── notes/           Pip's Notes source (bundled by esbuild)
│   ├── notes-dock.js    the notes panel inside the guide, and Clip to notes
│   └── notes.html       the pop-out notes window
├── scripts/             build steps (fonts, book, notes, page, zip)
├── build/               app icons
└── docs/images/         screenshots for this README
```

Files made by `npm run build` (`src/index.html`, `src/book-data.js`, `src/book/`, `src/fonts/`, `src/notes.bundle.js`, `src/notes.css`) are not checked in.

---

## 🤝 Contributing

Found a typo, a broken link, or a better resource for a concept? Have an idea for a quest? Please [open an issue](https://github.com/sarthax10/pips-rust-sprint/issues) or a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## 📜 Credits and license

- Code and artwork: **MIT**, see [LICENSE](LICENSE).
- *The Rust Programming Language* by Steve Klabnik, Carol Nichols and Chris Krycho, with contributions from the Rust Community. MIT / Apache-2.0. It isn't stored in this repo; the build reads it from your own Rust install.
- Fonts from [Fontsource](https://fontsource.org) under the SIL Open Font License.
- Editor: [CodeMirror](https://codemirror.net), [marked](https://marked.js.org) and [DOMPurify](https://github.com/cure53/DOMPurify).

Full list in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Pip's Rust Sprint is a fan-made learning project and isn't affiliated with the Rust Project or the Rust Foundation.

<div align="center">

**Happy hacking. Pinch believes in you. 🦀**

</div>
