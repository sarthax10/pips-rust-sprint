// Pip's Notes — plain Markdown files in a folder you own (Documents\Pip's Rust Notes by default).
// Folders are notebooks. App-only data (pins, colours, flashcard schedule) lives in .pip/.
// Deleting moves a note into .trash/, so nothing is lost by accident.
const fs = require('fs'), path = require('path');

const SKIP = new Set(['.pip', '.trash', 'attachments', '.git', '.obsidian']);

function createStore(root) {
  const P = rel => {
    const abs = path.resolve(root, rel || '');
    if (abs !== root && !abs.startsWith(root + path.sep)) throw new Error('path outside the notes folder');
    return abs;
  };
  const rel = abs => path.relative(root, abs).split(path.sep).join('/');
  const ensure = d => fs.mkdirSync(d, { recursive: true });
  const clean = s => String(s || '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Untitled';

  function readJson(name, def) { try { return JSON.parse(fs.readFileSync(P('.pip/' + name), 'utf8')); } catch { return def; } }
  function writeJson(name, v) { ensure(P('.pip')); fs.writeFileSync(P('.pip/' + name), JSON.stringify(v, null, 1)); }

  function unique(dir, base, ext = '.md') {
    let n = 1, name = base + ext;
    while (fs.existsSync(path.join(dir, name))) name = `${base} ${++n}${ext}`;
    return path.join(dir, name);
  }

  function seed() {
    ensure(root);
    if (fs.readdirSync(root).some(f => !f.startsWith('.'))) return;
    for (const f of ['Inbox', 'Rust Book', 'Compiler Errors', 'Projects']) ensure(path.join(root, f));
    fs.writeFileSync(path.join(root, 'Inbox', 'Welcome to Pip’s Notes.md'), WELCOME);
  }

  function info(abs, withText) {
    const st = fs.statSync(abs), text = fs.readFileSync(abs, 'utf8');
    const r = rel(abs), parts = r.split('/');
    const tags = [...new Set([...text.matchAll(/(?:^|\s)#([A-Za-z][\w/-]{1,40})/g)].map(m => m[1].toLowerCase()))];
    const links = [...new Set([...text.matchAll(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)].map(m => m[1].trim()))];
    const cards = text.replace(/```[\s\S]*?```/g, '').split('\n').filter(l => /\S\s+::\s+\S/.test(l.replace(/`[^`]*`/g, 'x')) && !/^\s*(?:[-*]\s+)?question\s+::/.test(l)).length;
    const todo = [...text.matchAll(/^\s*[-*] \[( |x|X)\]/gm)];
    const excerpt = text.replace(/^---[\s\S]*?---\n/, '').replace(/```[\s\S]*?```/g, ' ⟨code⟩ ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/[#>*_`\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
    const o = { path: r, folder: parts.slice(0, -1).join('/'), title: parts[parts.length - 1].replace(/\.md$/i, ''), mtime: st.mtimeMs, ctime: st.birthtimeMs || st.ctimeMs, size: st.size, words: (text.match(/\S+/g) || []).length, tags, links, cards, todo: todo.length, done: todo.filter(m => m[1] !== ' ').length, excerpt, hasCode: /```/.test(text) };
    if (withText) o.text = text;
    return o;
  }

  function walk(dir, out, folders) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) { folders.push(rel(abs)); walk(abs, out, folders); }
      else if (/\.md$/i.test(e.name)) { try { out.push(info(abs, true)); } catch {} }
    }
  }

  return {
    root,
    list() {
      seed();
      const notes = [], folders = [];
      walk(root, notes, folders);
      return { root, notes, folders: folders.sort((a, b) => a.localeCompare(b)), meta: readJson('meta.json', {}) };
    },
    read(r) { return fs.readFileSync(P(r), 'utf8'); },
    write(r, text) { const abs = P(r); ensure(path.dirname(abs)); fs.writeFileSync(abs, text); return info(abs); },
    create(folder, title, text = '') {
      const dir = P(folder || ''); ensure(dir);
      const abs = unique(dir, clean(title));
      fs.writeFileSync(abs, text);
      return info(abs);
    },
    rename(r, title) {
      const abs = P(r), dir = path.dirname(abs), want = clean(title);
      const old = path.basename(abs, '.md');
      if (want === old) return { path: r };
      const to = unique(dir, want);
      fs.renameSync(abs, to);
      const newRel = rel(to), newTitle = path.basename(to, '.md');
      // keep [[wiki links]] pointing at the renamed note
      const all = []; walk(root, all, []);
      const re = new RegExp('\\[\\[' + old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\]|#])', 'g');
      for (const n of all) if (re.test(n.text)) { re.lastIndex = 0; fs.writeFileSync(P(n.path), n.text.replace(re, '[[' + newTitle)); }
      this.moveMeta(r, newRel);
      return { path: newRel };
    },
    move(r, folder) {
      const abs = P(r), dir = P(folder || ''); ensure(dir);
      const to = unique(dir, path.basename(abs, '.md'));
      fs.renameSync(abs, to);
      this.moveMeta(r, rel(to));
      return { path: rel(to) };
    },
    trash(r) {
      const abs = P(r), t = P('.trash'); ensure(t);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const to = path.join(t, `${stamp}__${r.replace(/\//g, '__')}`);
      fs.renameSync(abs, to);
      return { trashed: path.basename(to) };
    },
    listTrash() {
      const t = P('.trash'); if (!fs.existsSync(t)) return [];
      return fs.readdirSync(t).filter(f => f.endsWith('.md')).map(f => {
        const [stamp, ...rest] = f.split('__'); const orig = rest.join('/');
        return { file: f, original: orig, title: path.basename(orig, '.md'), deleted: stamp.replace(/T(\d\d)-(\d\d)-(\d\d)/, ' $1:$2'), excerpt: fs.readFileSync(path.join(t, f), 'utf8').slice(0, 160) };
      }).sort((a, b) => b.file.localeCompare(a.file));
    },
    restore(file) {
      const from = P('.trash/' + path.basename(file));
      const orig = path.basename(file).split('__').slice(1).join('/');
      const dest = P(orig); ensure(path.dirname(dest));
      const to = unique(path.dirname(dest), path.basename(dest, '.md'));
      fs.renameSync(from, to);
      return { path: rel(to) };
    },
    emptyTrash() { const t = P('.trash'); if (fs.existsSync(t)) for (const f of fs.readdirSync(t)) fs.rmSync(path.join(t, f), { force: true }); return true; },
    createFolder(name) { const r = clean(name).replace(/\./g, ''); ensure(P(r)); return r; },
    renameFolder(from, to) { const a = P(from), b = path.join(path.dirname(a), clean(to)); if (fs.existsSync(b)) throw new Error('A notebook with that name already exists'); fs.renameSync(a, b); return rel(b); },
    deleteFolder(r) {
      // notes inside go to the trash first; then the empty folder is removed
      const abs = P(r); if (!r) throw new Error('no folder');
      const inside = []; walk(abs, inside, []);
      for (const n of inside) this.trash(n.path);
      fs.rmSync(abs, { recursive: true, force: true });
      return inside.length;
    },
    getMeta() { return readJson('meta.json', {}); },
    setMeta(r, patch) { const m = readJson('meta.json', {}); m[r] = { ...(m[r] || {}), ...patch }; for (const k in m[r]) if (m[r][k] == null || m[r][k] === false) delete m[r][k]; if (!Object.keys(m[r]).length) delete m[r]; writeJson('meta.json', m); return m; },
    moveMeta(from, to) { const m = readJson('meta.json', {}); if (m[from]) { m[to] = m[from]; delete m[from]; writeJson('meta.json', m); } },
    getCards() { return readJson('cards.json', {}); },
    setCard(id, v) { const c = readJson('cards.json', {}); c[id] = v; writeJson('cards.json', c); return true; },
    saveImage(bytes, ext) {
      const dir = P('attachments'); ensure(dir);
      const name = 'img-' + new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6) + '.' + (/^(png|jpe?g|gif|webp)$/i.test(ext) ? ext.toLowerCase() : 'png');
      fs.writeFileSync(path.join(dir, name), Buffer.from(bytes));
      return 'attachments/' + name;
    }
  };
}

const WELCOME = `# Welcome to Pip’s Notes 🦀

Your notes are plain **Markdown files** in your Documents folder, so you own them. Open them in VS Code, back them up, or put them in Git.

## Try these
- [ ] Type \`/\` on an empty line for the command menu (code, callouts, templates, flashcards)
- [ ] Press **Ctrl+Shift+L** to link the Book page you are reading
- [ ] Select text in the Book and press **Clip to notes**
- [ ] Pop this editor into its own window with the ⧉ button, then pin it on top of VS Code
- [ ] Write a flashcard, then open **Review**

## Flashcards
Any line written as \`question :: answer\` becomes a card.
- What does \`&mut T\` give you? :: A unique, mutable borrow. Only one at a time.
- Which trait runs code when a value goes out of scope? :: \`Drop\`

## Callouts
> [!brain] Brain power
> Why can there be only one owner of a \`String\`?

> [!warning] Watch it!
> Moving a value means the old variable can no longer be used.

## Rust code
\`\`\`rust
fn main() {
    let s = String::from("hello");
    let r = &s;
    println!("{r}, world");
}
\`\`\`

Link other notes with double brackets, like [[Rust Book]] or any note title. #welcome
`;

module.exports = { createStore };
