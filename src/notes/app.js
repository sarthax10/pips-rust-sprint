/* =========================================================
   PIP'S NOTES — a Markdown notebook for learning Rust.
   One app, two homes: docked inside the guide, or popped out
   into its own always-on-top window. Notes are .md files.
   ========================================================= */
import { EditorView, keymap, Decoration, ViewPlugin, WidgetType, placeholder, drawSelection, dropCursor, highlightActiveLine } from '@codemirror/view';
import { EditorState, EditorSelection } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage, markdownKeymap } from '@codemirror/lang-markdown';
import { rust } from '@codemirror/lang-rust';
import { LanguageDescription, LanguageSupport, StreamLanguage, syntaxHighlighting, HighlightStyle, syntaxTree, bracketMatching } from '@codemirror/language';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { toml } from '@codemirror/legacy-modes/mode/toml';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { tags as t } from '@lezer/highlight';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

const api = window.pipWindow;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = { none: ['No colour', 'var(--card)'], mustard: ['Mustard', '#F3D98B'], peach: ['Peach', '#F7CFA8'], rose: ['Rose', '#F4C4C0'], lilac: ['Lilac', '#D9CBEF'], sky: ['Sky', '#C3DAF0'], teal: ['Teal', '#B9DCD6'], sage: ['Sage', '#CFDDB5'] };
const CALLOUTS = { brain: 'Brain power', warning: 'Watch it!', tip: 'Pip’s tip', compiler: 'The compiler says', question: 'There are no dumb questions', bullet: 'Bullet points', note: 'Note' };

/* ---------- tiny SVG icons, drawn with the same chunky line ---------- */
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const IC = {
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  all: I('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
  pin: I('<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>'),
  cards: I('<rect x="3" y="7" width="14" height="11" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v9"/>'),
  trash: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  folder: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  tag: I('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor"/>'),
  search: I('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>'),
  grid: I('<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/>'),
  list: I('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>'),
  menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  write: I('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  split: I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>'),
  read: I('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  link: I('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),
  more: I('<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>'),
  palette: I('<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-3 3-5c0-4-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>'),
  outline: I('<path d="M4 6h16M8 12h12M12 18h8"/>'),
  popout: I('<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M14 3h7v7M21 3l-9 9"/>'),
  popin: I('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/><path d="M8 9l3 3-3 3"/>'),
  close: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  template: I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
  folderOpen: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v1"/><path d="M3 19l3-8h16l-3 8z"/>'),
  focus: I('<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>'),
  clip: I('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>'),
  code: I('<path d="M8 8l-5 4 5 4M16 8l5 4-5 4"/>'),
  check: I('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12l3 3 5-6"/>')
};

/* ---------- state ---------- */
const UIKEY = 'pip-notes-ui-';
let S = {
  mode: 'dock', notes: [], folders: [], meta: {}, cards: {}, root: '',
  filter: { kind: 'all', value: '' }, q: '', sort: 'edited', view: 'cards',
  cur: null, text: '', dirty: false, savedAt: 0, edMode: 'write', aside: false, layout: 'wide', pane: 'list', drawer: false,
  ctx: null, me: 0, focus: false, trash: []
};
let root, view, saveTimer = null, lastLocalEdit = 0;

function loadUI() { try { Object.assign(S, JSON.parse(localStorage.getItem(UIKEY + S.mode) || '{}')); } catch {} }
function saveUI() { const { filter, sort, view: v, cur, edMode, aside } = S; try { localStorage.setItem(UIKEY + S.mode, JSON.stringify({ filter, sort, view: v, cur, edMode, aside })); } catch {} }

/* =========================================================
   EDITOR (CodeMirror 6, Markdown with live styling)
   ========================================================= */
const codeLanguages = [
  LanguageDescription.of({ name: 'rust', alias: ['rs'], support: rust() }),
  LanguageDescription.of({ name: 'shell', alias: ['sh', 'bash', 'console', 'terminal', 'powershell', 'ps', 'ps1', 'cmd'], support: new LanguageSupport(StreamLanguage.define(shell)) }),
  LanguageDescription.of({ name: 'toml', alias: ['cargo'], support: new LanguageSupport(StreamLanguage.define(toml)) })
];
const mdStyle = HighlightStyle.define([
  { tag: t.heading1, fontSize: '1.65em', fontFamily: 'var(--f-display)', fontWeight: 'var(--fw,400)', lineHeight: '1.25' },
  { tag: t.heading2, fontSize: '1.35em', fontFamily: 'var(--f-display)', fontWeight: 'var(--fw,400)', color: 'var(--rust-dk)' },
  { tag: t.heading3, fontSize: '1.15em', fontWeight: '800' },
  { tag: [t.heading4, t.heading5, t.heading6], fontWeight: '800', color: 'var(--soft)' },
  { tag: t.strong, fontWeight: '800' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through', opacity: '.65' },
  { tag: t.link, color: 'var(--link)', textDecoration: 'underline' },
  { tag: t.url, color: 'var(--soft)', opacity: '.75' },
  { tag: t.quote, color: 'var(--soft)' },
  { tag: t.monospace, fontFamily: 'var(--f-mono)', fontSize: '.9em', background: 'var(--oat)', borderRadius: '5px', padding: '0 .2em' },
  { tag: [t.processingInstruction, t.meta, t.contentSeparator], color: 'var(--soft)', opacity: '.55' },
  // code inside fenced blocks (dark slab)
  { tag: t.keyword, color: '#E89B72' }, { tag: [t.string, t.special(t.string)], color: '#C3CDA9' },
  { tag: t.comment, color: '#9C8C77', fontStyle: 'italic' }, { tag: [t.number, t.bool], color: '#F0B86E' },
  { tag: [t.typeName, t.className, t.namespace], color: '#9FC6C0' }, { tag: t.macroName, color: '#EFD48B' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#F3D9A4' }, { tag: t.lifetime ?? t.labelName, color: '#E2A8C9' },
  { tag: [t.attributeName, t.annotation], color: '#B8A98F' }, { tag: t.operator, color: '#E9DABD' }
]);

class CheckWidget extends WidgetType {
  constructor(on, pos) { super(); this.on = on; this.pos = pos; }
  eq(o) { return o.on === this.on && o.pos === this.pos; }
  toDOM() {
    const b = document.createElement('span');
    b.className = 'cm-check' + (this.on ? ' on' : ''); b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(this.on));
    b.dataset.pos = this.pos; b.title = this.on ? 'Mark as not done' : 'Mark as done';
    return b;
  }
  ignoreEvent() { return false; }
}
const RE_WIKI = /\[\[[^\]\n]+\]\]/g, RE_TAG = /(^|\s)(#[A-Za-z][\w/-]{1,40})/g, RE_PIP = /\]\((pip:[^)\s]+)\)/g;
function buildDecos(v) {
  const b = [], doc = v.state.doc;
  const lines = new Map();
  const addLine = (pos, cls) => { const l = doc.lineAt(pos); lines.set(l.from, (lines.get(l.from) || '') + ' ' + cls); };
  for (const { from, to } of v.visibleRanges) {
    syntaxTree(v.state).iterate({
      from, to,
      enter(n) {
        if (n.name === 'FencedCode') {
          const a = doc.lineAt(n.from).number, z = doc.lineAt(n.to).number;
          for (let i = a; i <= z; i++) addLine(doc.line(i).from, 'cm-cb' + (i === a ? ' cm-cb-top' : '') + (i === z ? ' cm-cb-bot' : ''));
          return false;
        }
        if (n.name === 'TaskMarker') {
          const on = /x/i.test(doc.sliceString(n.from, n.to));
          b.push(Decoration.replace({ widget: new CheckWidget(on, n.from) }).range(n.from, n.to));
          if (on) { const l = doc.lineAt(n.from); if (n.to + 1 < l.to) b.push(Decoration.mark({ class: 'cm-done' }).range(n.to + 1, l.to)); }
        }
        if (n.name === 'Blockquote') {
          const first = doc.lineAt(n.from), m = /^>\s*\[!(\w+)\]/.exec(first.text);
          const a = first.number, z = doc.lineAt(n.to).number;
          for (let i = a; i <= z; i++) addLine(doc.line(i).from, m ? `cm-callout cm-co-${m[1].toLowerCase()}${i === a ? ' cm-co-top' : ''}` : 'cm-bq');
        }
        if (n.name === 'HorizontalRule') addLine(n.from, 'cm-hr');
      }
    });
    const text = doc.sliceString(from, to);
    for (const m of text.matchAll(RE_WIKI)) b.push(Decoration.mark({ class: 'cm-wiki', attributes: { title: 'Ctrl+click to open' } }).range(from + m.index, from + m.index + m[0].length));
    for (const m of text.matchAll(RE_TAG)) { const s = from + m.index + m[1].length; const l = doc.lineAt(s); if (/^\s*#+\s/.test(l.text) && s === l.from) continue; b.push(Decoration.mark({ class: 'cm-tag' }).range(s, s + m[2].length)); }
    for (const m of text.matchAll(RE_PIP)) b.push(Decoration.mark({ class: 'cm-piplink', attributes: { title: 'Ctrl+click to open in the guide' } }).range(from + m.index + 2, from + m.index + 2 + m[1].length));
    let p = from;
    for (const ln of text.split('\n')) { if (/\S\s+::\s+\S/.test(ln.replace(/`[^`]*`/g, 'x')) && !/^\s*(\/\/|```)/.test(ln)) addLine(p, 'cm-card'); p += ln.length + 1; }
  }
  for (const [pos, cls] of lines) b.push(Decoration.line({ class: cls.trim() }).range(pos));
  return Decoration.set(b, true);
}
const livePlugin = ViewPlugin.fromClass(class {
  constructor(v) { this.decorations = buildDecos(v); }
  update(u) { if (u.docChanged || u.viewportChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) this.decorations = buildDecos(u.view); }
}, { decorations: v => v.decorations });

/* ---------- autocomplete: [[wiki links]] and the / command menu ---------- */
function wikiSource(ctx) {
  const m = ctx.matchBefore(/\[\[[^\]\n]*/); if (!m) return null;
  return { from: m.from + 2, options: S.notes.filter(n => n.path !== S.cur).map(n => ({ label: n.title, detail: n.folder || '', apply: n.title + ']]', type: 'text' })), validFor: /^[^\]\n]*$/ };
}
const SLASH = [
  ['h1', 'Heading 1', 'Big title', () => '# '], ['h2', 'Heading 2', 'Section', () => '## '], ['h3', 'Heading 3', 'Sub-section', () => '### '],
  ['todo', 'To-do', 'Checkbox item', () => '- [ ] '], ['bullet', 'Bullet list', '', () => '- '], ['numbered', 'Numbered list', '', () => '1. '],
  ['quote', 'Quote', '', () => '> '], ['divider', 'Divider', '', () => '---\n'],
  ['rust', 'Rust code', 'Fenced, highlighted', () => '```rust\n|\n```'], ['terminal', 'Terminal output', 'cargo run, errors', () => '```console\n$ |\n```'], ['toml', 'Cargo.toml', '', () => '```toml\n[dependencies]\n|\n```'],
  ['brain', 'Callout: Brain power', 'A question to chew on', () => '> [!brain] Brain power\n> |'], ['warning', 'Callout: Watch it!', 'A gotcha', () => '> [!warning] Watch it!\n> |'],
  ['tip', 'Callout: Pip’s tip', '', () => '> [!tip] Pip’s tip\n> |'], ['compiler', 'Callout: The compiler says', 'Paste an error', () => '> [!compiler] error[E0|]\n> '],
  ['question', 'Callout: No dumb questions', 'Q and A', () => '> [!question] There are no dumb questions\n> **Q:** |\n> **A:** '],
  ['card', 'Flashcard', 'question :: answer', () => '| :: '], ['table', 'Table', '', () => '| Thing | Notes |\n| --- | --- |\n| | |'],
  ['link', 'Link the page I’m reading', 'From the guide', () => pageLinkText() || ''], ['note', 'Link another note', '[[…]]', () => '[[|]]'],
  ['date', 'Today’s date', '', () => new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })],
  ['chapter', 'Template: chapter notes', 'For the page you are on', () => TEMPLATES.chapter.body()], ['error', 'Template: compiler error log', '', () => TEMPLATES.error.body()],
  ['concept', 'Template: concept card', 'Explain it like you teach it', () => TEMPLATES.concept.body()], ['daily', 'Template: daily log', '', () => TEMPLATES.daily.body()]
];
function slashSource(ctx) {
  const m = ctx.matchBefore(/(?:^|\s)\/[\w-]*$/); if (!m) return null;
  const from = m.text.startsWith('/') ? m.from : m.from + 1;
  if (ctx.state.doc.lineAt(from).text.trimStart().startsWith('```')) return null;
  return {
    from, filter: true,
    options: SLASH.map(([k, label, detail, fn], i) => ({ label: '/' + k, displayLabel: label, detail, boost: -i / 100, type: k.startsWith('h') ? 'keyword' : 'text', apply: (v, _c, a, b) => insertSnippet(v, fn(), a, b) }))
  };
}
function insertSnippet(v, text, from, to) {
  const caret = text.indexOf('|'); const ins = text.replace('|', '');
  v.dispatch({ changes: { from, to, insert: ins }, selection: { anchor: from + (caret < 0 ? ins.length : caret) }, scrollIntoView: true });
  v.focus();
}

/* ---------- formatting commands ---------- */
function wrap(mark, mark2 = mark) {
  return v => {
    v.dispatch(v.state.changeByRange(r => {
      const txt = v.state.sliceDoc(r.from, r.to);
      const before = v.state.sliceDoc(r.from - mark.length, r.from), after = v.state.sliceDoc(r.to, r.to + mark2.length);
      if (before === mark && after === mark2) return { changes: [{ from: r.from - mark.length, to: r.from }, { from: r.to, to: r.to + mark2.length }], range: EditorSelection.range(r.from - mark.length, r.to - mark.length) };
      return { changes: { from: r.from, to: r.to, insert: mark + txt + mark2 }, range: EditorSelection.range(r.from + mark.length, r.to + mark.length) };
    }));
    v.focus(); return true;
  };
}
function linePrefix(prefix) {
  return v => {
    const changes = [], seen = new Set();
    for (const r of v.state.selection.ranges) for (let p = r.from; p <= r.to;) {
      const l = v.state.doc.lineAt(p); if (seen.has(l.from)) break; seen.add(l.from);
      const m = /^(#{1,6} |[-*] \[[ xX]\] |[-*] |\d+\. |> )/.exec(l.text);
      if (m && m[1] === prefix) changes.push({ from: l.from, to: l.from + m[1].length });
      else changes.push({ from: l.from, to: l.from + (m ? m[1].length : 0), insert: prefix });
      p = l.to + 1;
    }
    v.dispatch({ changes }); v.focus(); return true;
  };
}
function codeBlock(v) {
  const r = v.state.selection.main, txt = v.state.sliceDoc(r.from, r.to);
  const ins = '```rust\n' + (txt || '') + '\n```';
  v.dispatch({ changes: { from: r.from, to: r.to, insert: ins }, selection: { anchor: r.from + 8 + (txt ? txt.length : 0) } }); v.focus(); return true;
}
const FMT = [
  ['bold', 'Bold (Ctrl+B)', '<b>B</b>', wrap('**')], ['italic', 'Italic (Ctrl+I)', '<i>I</i>', wrap('*')], ['strike', 'Strikethrough', '<s>S</s>', wrap('~~')],
  ['icode', 'Inline code (Ctrl+E)', '<span class="mono">`x`</span>', wrap('`')], ['sep'],
  ['h1', 'Heading 1', 'H1', linePrefix('# ')], ['h2', 'Heading 2', 'H2', linePrefix('## ')], ['sep'],
  ['ul', 'Bullet list', IC.list, linePrefix('- ')], ['todo', 'To-do (Ctrl+L)', IC.check, linePrefix('- [ ] ')], ['quote', 'Quote', '<b>❝</b>', linePrefix('> ')], ['sep'],
  ['code', 'Rust code block (Ctrl+Shift+K)', IC.code, codeBlock], ['link', 'Link (Ctrl+K)', IC.link, v => { const r = v.state.selection.main, txt = v.state.sliceDoc(r.from, r.to) || 'text'; v.dispatch({ changes: { from: r.from, to: r.to, insert: `[${txt}](url)` }, selection: { anchor: r.from + txt.length + 3, head: r.from + txt.length + 6 } }); v.focus(); return true; }],
  ['card', 'Flashcard (question :: answer)', IC.cards, v => { const l = v.state.doc.lineAt(v.state.selection.main.head); const add = l.text.includes('::') ? '' : (l.text.trim() ? ' :: ' : ' :: '); v.dispatch({ changes: { from: l.to, insert: add }, selection: { anchor: l.to + add.length } }); v.focus(); return true; }]
];
const fmtKeys = keymap.of([
  { key: 'Mod-b', run: wrap('**') }, { key: 'Mod-i', run: wrap('*') }, { key: 'Mod-e', run: wrap('`') }, { key: 'Mod-l', run: linePrefix('- [ ] ') },
  { key: 'Mod-Shift-k', run: codeBlock }, { key: 'Mod-k', run: FMT.find(f => f[0] === 'link')[3] },
  { key: 'Mod-Shift-l', run: v => { const t = pageLinkText(); if (!t) { toast('Open a page in the guide first'); return true; } v.dispatch(v.state.replaceSelection(t)); return true; } },
  { key: 'Mod-s', run: () => { flush(); toast('Saved'); return true; } }
]);

function makeEditor(el) {
  return new EditorView({
    parent: el,
    state: newState(''),
  });
}
function newState(doc) {
  return EditorState.create({
    doc,
    extensions: [
      history(), drawSelection(), dropCursor(), highlightActiveLine(), bracketMatching(), closeBrackets(), highlightSelectionMatches(),
      EditorView.lineWrapping,
      markdown({ base: markdownLanguage, codeLanguages, addKeymap: true }),
      syntaxHighlighting(mdStyle), livePlugin,
      autocompletion({ override: [slashSource, wikiSource], icons: false }),
      placeholder('Start writing…  Type / for commands, [[ to link a note'),
      fmtKeys,
      keymap.of([...closeBracketsKeymap, ...completionKeymap, ...markdownKeymap, ...searchKeymap, ...historyKeymap, indentWithTab, ...defaultKeymap]),
      EditorView.updateListener.of(u => { if (u.docChanged) onEdit(u.state.doc.toString()); if (u.selectionSet || u.docChanged) footer(); }),
      EditorView.domEventHandlers({
        mousedown(e, v) {
          const chk = e.target.closest('.cm-check');
          if (chk) { const p = +chk.dataset.pos, on = chk.classList.contains('on'); v.dispatch({ changes: { from: p + 1, to: p + 2, insert: on ? ' ' : 'x' } }); e.preventDefault(); return true; }
          if (!(e.ctrlKey || e.metaKey)) return false;
          const pos = v.posAtCoords({ x: e.clientX, y: e.clientY }); if (pos == null) return false;
          const l = v.state.doc.lineAt(pos), off = pos - l.from;
          for (const m of l.text.matchAll(/\[\[([^\]\n]+)\]\]/g)) if (off >= m.index && off <= m.index + m[0].length) { openWiki(m[1]); e.preventDefault(); return true; }
          for (const m of l.text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) if (off >= m.index && off <= m.index + m[0].length) { followHref(m[1]); e.preventDefault(); return true; }
          return false;
        },
        paste(e, v) { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); addImage(f, v); return true; } return false; },
        drop(e, v) { const f = [...(e.dataTransfer?.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); addImage(f, v, v.posAtCoords({ x: e.clientX, y: e.clientY })); return true; } return false; }
      })
    ]
  });
}
async function addImage(file, v, at) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const rel = await api.notes('saveImage', bytes, (file.type.split('/')[1] || 'png'));
  const pos = at ?? v.state.selection.main.head, ins = `![${file.name.replace(/\.[^.]+$/, '') || 'image'}](${rel})`;
  v.dispatch({ changes: { from: pos, insert: ins }, selection: { anchor: pos + ins.length } });
  toast('Image saved in your notes folder');
}

/* =========================================================
   PREVIEW (Markdown → themed HTML)
   ========================================================= */
const KW = 'fn|let|mut|pub|struct|enum|impl|trait|for|in|if|else|match|loop|while|return|use|mod|crate|self|Self|super|where|as|move|async|await|unsafe|dyn|const|static|type|ref|break|continue|true|false|extern';
const RX = new RegExp(`(//[^\\n]*)|("(?:[^"\\\\]|\\\\.)*")|('(?:[^'\\\\]|\\\\.)')|('[a-z_]+\\b)|(#\\[[^\\]]*\\])|(\\b\\d[\\d_]*(?:\\.\\d+)?\\b)|(\\b[a-z_][a-z0-9_]*!)|(\\b(?:${KW})\\b)|(\\b[A-Z][A-Za-z0-9_]*\\b)`, 'g');
function hl(src) {
  let out = '', last = 0;
  src.replace(RX, (m, c, s, ch, l, a, n, mac, k, ty, i) => { out += esc(src.slice(last, i)); last = i + m.length; const cls = c ? 'c' : s || ch ? 's' : l ? 'l' : a ? 'a' : n ? 'num' : mac ? 'm' : k ? 'k' : 't'; out += `<span class="${cls}">${esc(m)}</span>`; return m; });
  return out + esc(src.slice(last));
}
let mdCount = 0;
marked.use({
  gfm: true, breaks: false,
  renderer: {
    code({ text, lang }) {
      const L = (lang || '').trim().split(/\s/)[0].toLowerCase();
      const isRust = L === 'rust' || L === 'rs' || (!L && /\bfn\b|\blet\b|::/.test(text));
      const body = isRust ? hl(text) : esc(text);
      const play = isRust ? `<a class="pn-play" href="https://play.rust-lang.org/?version=stable&amp;mode=debug&amp;edition=2024&amp;code=${encodeURIComponent(text)}" target="_blank" rel="noopener">Run ▸</a>` : '';
      return `<div class="pn-code"><div class="pn-code-bar"><i></i><i></i><i></i><span>${esc(L || (isRust ? 'rust' : 'text'))}</span>${play}<button class="pn-copy" data-copy="${esc(text)}">Copy</button></div><pre><code>${body}</code></pre></div>`;
    },
    blockquote({ tokens }) {
      const inner = this.parser.parse(tokens);
      const m = /^<p>\[!(\w+)\]\s*([^\n<]*)(?:\n|<br>)?/.exec(inner);
      if (m) {
        const k = m[1].toLowerCase(), title = m[2].trim() || CALLOUTS[k] || k;
        return `<div class="pn-callout co-${esc(k)}"><span class="pn-co-tag">${esc(title)}</span>${inner.replace(m[0], '<p>')}</div>`;
      }
      return `<blockquote>${inner}</blockquote>`;
    },
    listitem(item) {
      let html = this.parser.parse(item.tokens, !!item.loose);
      if (item.task) { const i = mdCount++; return `<li class="pn-task${item.checked ? ' done' : ''}"><input type="checkbox" data-task="${i}" ${item.checked ? 'checked' : ''}> ${html.replace(/^<input[^>]*> ?/, '')}</li>`; }
      return `<li>${html}</li>`;
    },
    checkbox() { return ''; }
  }
});
function wikiToMd(src) {
  // [[Note]] → link; question :: answer → flashcard chip (outside code fences)
  let inFence = false;
  return src.split('\n').map(l => {
    if (/^\s*```/.test(l)) { inFence = !inFence; return l; }
    if (inFence) return l;
    l = l.replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (_, a, b) => `[${(b || a).replace(/[[\]]/g, '')}](wiki:${encodeURIComponent(a.trim())})`);
    const c = /\S\s+::\s+\S/.test(l.replace(/`[^`]*`/g, 'x')) && /^(\s*(?:[-*]\s+)?)(.+?)\s+::\s+(.+)$/.exec(l);
    if (c) l = `${c[1]}<span class="pn-fc"><span class="q">${c[2]}</span><span class="a">${c[3]}</span></span>`;
    return l;
  }).join('\n');
}
function renderMd(src) {
  mdCount = 0;
  const html = marked.parse(wikiToMd(src));
  const clean = DOMPurify.sanitize(html, { ADD_ATTR: ['target', 'data-copy', 'data-task'], ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|pip|wiki|file):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i });
  const box = document.createElement('div'); box.innerHTML = clean;
  box.querySelectorAll('img').forEach(img => { const s = img.getAttribute('src') || ''; if (!/^(https?|file|data):/i.test(s)) img.src = 'file:///' + (S.root.replace(/\\/g, '/') + '/' + s).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:'); img.loading = 'lazy'; });
  box.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (/^https?:/i.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } if (/^wiki:/.test(h)) { a.classList.add('pn-wiki'); if (!findNote(decodeURIComponent(h.slice(5)))) a.classList.add('missing'); } if (/^pip:/.test(h)) a.classList.add('pn-piplink'); });
  box.querySelectorAll('h1,h2,h3').forEach((h, i) => h.id = 'pn-h-' + i);
  return box.innerHTML;
}

/* =========================================================
   TEMPLATES — shaped for learning Rust
   ========================================================= */
function pageLinkText() { const c = S.ctx; if (!c || !c.route) return ''; return `[${c.title}](pip:${c.route})`; }
const TEMPLATES = {
  chapter: { name: 'Chapter notes', icon: '📖', desc: 'For the page you are reading', title: () => S.ctx?.title ? S.ctx.title : 'Chapter notes', body: () => `${S.ctx?.route ? `Source: ${pageLinkText()}\n\n` : ''}## In one sentence\n\n\n## Key ideas\n- \n\n## Code I want to remember\n\`\`\`rust\n\n\`\`\`\n\n> [!brain] Brain power\n> What would break if Rust didn’t have this?\n\n## Flashcards\n- question :: answer\n\n## Still confused about\n- [ ] \n\n#rust ${S.ctx?.room ? '#' + S.ctx.room.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') : ''}\n` },
  error: { name: 'Compiler error log', icon: '🦀', desc: 'Turn an error into a lesson', title: () => 'Error E0', body: () => `> [!compiler] error[E0___]: \n> paste the first line of the error here\n\n## The code\n\`\`\`rust\n\n\`\`\`\n\n## What the compiler meant\n\n\n## The fix\n\`\`\`rust\n\n\`\`\`\n\n## Why it happens\n\n\n## Card\n- What causes E0___? :: \n\n#compiler-error\n` },
  concept: { name: 'Concept card', icon: '💡', desc: 'Explain it like you’re teaching it', title: () => 'Concept: ', body: () => `## Explain it to a friend\n\n\n## A tiny example\n\`\`\`rust\nfn main() {\n    \n}\n\`\`\`\n\n## Common mistakes\n> [!warning] Watch it!\n> \n\n## How it connects\n- Related: [[ ]]\n\n## Cards\n- What is ___? :: \n\n#concept\n` },
  daily: { name: 'Daily log', icon: '🗓', desc: 'What you did, learned, got stuck on', title: () => 'Log ' + new Date().toISOString().slice(0, 10), body: () => `## Today I\n- \n\n## Learned\n- \n\n## Stuck on\n- [ ] \n\n## Tomorrow\n- [ ] \n\n#log\n` },
  project: { name: 'Project / quest', icon: '🛠', desc: 'Plan and track a quest', title: () => 'Quest: ', body: () => `## Goal\n\n\n## Steps\n- [ ] cargo new …\n- [ ] \n\n## Crates used\n| Crate | Why |\n| --- | --- |\n| | |\n\n## Decisions\n\n\n## What I’d do differently\n\n\n#project\n` },
  blank: { name: 'Blank note', icon: '📝', desc: '', title: () => 'Untitled', body: () => '' }
};

/* =========================================================
   DATA
   ========================================================= */
async function refresh(keepText) {
  const d = await api.notes('list');
  S.notes = d.notes; S.folders = d.folders; S.meta = d.meta; S.root = d.root;
  S.cards = await api.notes('getCards');
  if (S.cur && !S.notes.some(n => n.path === S.cur)) S.cur = null;
  if (S.filter.kind === 'trash') S.trash = await api.notes('listTrash');
  renderAll(keepText);
}
const findNote = title => S.notes.find(n => n.title.toLowerCase() === String(title).trim().toLowerCase());
const metaOf = p => S.meta[p] || {};
function noteFilter(n) {
  const f = S.filter;
  if (f.kind === 'pinned' && !metaOf(n.path).pinned) return false;
  if (f.kind === 'folder' && n.folder !== f.value && !n.folder.startsWith(f.value + '/')) return false;
  if (f.kind === 'tag' && !n.tags.includes(f.value)) return false;
  if (f.kind === 'cards' && !n.cards) return false;
  if (S.q) { const q = S.q.toLowerCase(); if (!(n.title.toLowerCase().includes(q) || (n.text || '').toLowerCase().includes(q))) return false; }
  return true;
}
function visibleNotes() {
  const arr = S.notes.filter(noteFilter);
  const by = { edited: (a, b) => b.mtime - a.mtime, created: (a, b) => b.ctime - a.ctime, title: (a, b) => a.title.localeCompare(b.title) }[S.sort];
  return arr.sort((a, b) => (!!metaOf(b.path).pinned - !!metaOf(a.path).pinned) || by(a, b));
}
function allTags() { const m = new Map(); for (const n of S.notes) for (const t of n.tags) m.set(t, (m.get(t) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }
function backlinks(p) { const n = S.notes.find(x => x.path === p); if (!n) return []; const t = n.title.toLowerCase(); return S.notes.filter(x => x.path !== p && x.links.some(l => l.toLowerCase() === t)); }

/* ---------- flashcards (light SM-2) ---------- */
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function allCards() {
  const out = [];
  for (const n of S.notes) {
    let inFence = false;
    for (const l of (n.text || '').split('\n')) {
      if (/^\s*```/.test(l)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const m = /\S\s+::\s+\S/.test(l.replace(/`[^`]*`/g, 'x')) && /^\s*(?:[-*]\s+)?(.+?)\s+::\s+(.+)$/.exec(l);
      if (m && m[1].trim() !== 'question') { const id = hash(n.title + '|' + m[1].trim()); out.push({ id, q: m[1].trim(), a: m[2].trim(), note: n, s: S.cards[id] }); }
    }
  }
  return out;
}
const dueCards = () => allCards().filter(c => !c.s || c.s.due <= Date.now());

/* =========================================================
   RENDER
   ========================================================= */
function renderAll(keepText) { renderSide(); renderList(); renderEditorChrome(keepText); }

function renderSide() {
  const cnt = k => S.notes.filter(n => k(n)).length, f = S.filter, due = dueCards().length;
  const item = (kind, value, icon, label, n, extra = '') => `<button class="pn-nav${f.kind === kind && f.value === value ? ' on' : ''}" data-nf="${kind}" data-value="${esc(value)}" ${extra}>${icon}<span>${esc(label)}</span>${n != null ? `<em>${n}</em>` : ''}</button>`;
  const fl = S.folders.map((fo, i) => { const depth = fo.split('/').length - 1, name = fo.split('/').pop(); const col = ['#C4714E', '#D9A441', '#7FA6A0', '#A9B78F', '#9DB3C4', '#C79AE6', '#EC8DB8'][i % 7]; return `<div class="pn-folder-row" style="--d:${depth}">${item('folder', fo, `<i class="dot" style="background:${col}"></i>`, name, cnt(n => n.folder === fo || n.folder.startsWith(fo + '/')), `data-drop="${esc(fo)}"`)}<button class="pn-mini" data-folder-menu="${esc(fo)}" title="Notebook options">${IC.more}</button></div>`; }).join('');
  $('.pn-side', root).innerHTML = `
    <button class="pn-new" data-act="new">${IC.plus}<span>New note</span><kbd>Ctrl+N</kbd></button>
    <button class="pn-new tpl" data-act="templates">${IC.template}<span>From a template</span></button>
    <nav class="pn-navs">
      ${item('all', '', IC.all, 'All notes', S.notes.length)}
      ${item('pinned', '', IC.pin, 'Pinned', cnt(n => metaOf(n.path).pinned))}
      ${item('cards', '', IC.cards, 'Flashcards', allCards().length)}
      ${item('trash', '', IC.trash, 'Trash', null)}
    </nav>
    <button class="pn-review${due ? ' due' : ''}" data-act="review"><b>${due}</b><span>${due ? 'cards to review' : 'No cards due'}</span><small>${due ? 'Spaced repetition, 2 min' : 'Write “q :: a” to make one'}</small></button>
    <div class="pn-sh">Notebooks<button class="pn-mini" data-act="new-folder" title="New notebook">${IC.plus}</button></div>
    <div class="pn-folders">${fl || '<p class="pn-empty-s">No notebooks yet.</p>'}</div>
    <div class="pn-sh">Tags</div>
    <div class="pn-tags">${allTags().slice(0, 30).map(([t, n]) => `<button class="pn-tagpill${f.kind === 'tag' && f.value === t ? ' on' : ''}" data-nf="tag" data-value="${esc(t)}">#${esc(t)}<em>${n}</em></button>`).join('') || '<p class="pn-empty-s">Type #tag in a note.</p>'}</div>
    <button class="pn-folderlink" data-act="open-folder">${IC.folderOpen}<span>Open notes folder</span></button>`;
}

function fmtDate(ms) {
  const d = new Date(ms), now = new Date(), diff = (now - d) / 1000;
  if (diff < 60) return 'just now'; if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (diff < 6 * 86400) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}
function listTitle() {
  const f = S.filter;
  return { all: 'All notes', pinned: 'Pinned', cards: 'Notes with flashcards', trash: 'Trash', folder: f.value.split('/').pop(), tag: '#' + f.value }[f.kind] || 'Notes';
}
function renderList() {
  const el = $('.pn-list', root);
  const head = `<div class="pn-list-h">
      <button class="pn-icon only-narrow" data-act="drawer" title="Notebooks and tags">${IC.menu}</button>
      <h2>${esc(listTitle())}</h2>
      <div class="pn-seg" role="group" aria-label="View">${['cards', 'list'].map(v => `<button data-view="${v}" aria-pressed="${S.view === v}" title="${v === 'cards' ? 'Card grid' : 'Compact list'}">${v === 'cards' ? IC.grid : IC.list}</button>`).join('')}</div>
    </div>
    <label class="pn-search">${IC.search}<input id="pnSearch" type="search" placeholder="Search all notes  (Ctrl+Shift+F)" value="${esc(S.q)}"></label>
    <div class="pn-sort">Sort: ${['edited', 'created', 'title'].map(s => `<button data-sort="${s}" aria-pressed="${S.sort === s}">${s === 'edited' ? 'Last edited' : s === 'created' ? 'Created' : 'A–Z'}</button>`).join('')}</div>`;
  if (S.filter.kind === 'trash') {
    el.innerHTML = head + `<div class="pn-trash-note">Deleted notes wait here. Restore one, or empty the trash to delete them for good.</div>
      <div class="pn-items list">${S.trash.map(x => `<div class="pn-item trash"><b>${esc(x.title)}</b><small>from ${esc(x.original.split('/').slice(0, -1).join('/') || 'top level')} · deleted ${esc(x.deleted)}</small><p>${esc(x.excerpt)}</p><button class="pn-btn small" data-restore="${esc(x.file)}">Restore</button></div>`).join('') || '<p class="pn-empty">The trash is empty.</p>'}</div>
      ${S.trash.length ? `<div class="pn-trash-foot" id="pnEmptyArea"><button class="pn-btn ghost small" data-act="empty-ask">Empty trash…</button></div>` : ''}`;
    return;
  }
  const arr = visibleNotes();
  const items = arr.map(n => {
    const m = metaOf(n.path), col = m.color && COLORS[m.color] ? m.color : '';
    const prog = n.todo ? `<span class="pn-chip">${IC.check}${n.done}/${n.todo}</span>` : '';
    const snip = S.q ? (() => { const i = (n.text || '').toLowerCase().indexOf(S.q.toLowerCase()); return i >= 0 ? '…' + esc(n.text.slice(Math.max(0, i - 50), i)) + '<mark>' + esc(n.text.slice(i, i + S.q.length)) + '</mark>' + esc(n.text.slice(i + S.q.length, i + 90)) + '…' : esc(n.excerpt); })() : esc(n.excerpt);
    return `<article class="pn-item${S.cur === n.path ? ' on' : ''}${col ? ' c-' + col : ''}" data-open="${esc(n.path)}" draggable="true" tabindex="0">
      <div class="pn-item-h"><b>${esc(n.title)}</b>${m.pinned ? `<span class="pn-pinned" title="Pinned">${IC.pin}</span>` : ''}</div>
      <p>${snip || '<span class="pn-muted">Empty note</span>'}</p>
      <div class="pn-item-f"><span>${fmtDate(n.mtime)}</span>${n.folder ? `<span class="pn-chip f">${esc(n.folder.split('/').pop())}</span>` : ''}${n.hasCode ? `<span class="pn-chip">${IC.code}</span>` : ''}${n.cards ? `<span class="pn-chip">${IC.cards}${n.cards}</span>` : ''}${prog}${n.tags.slice(0, 2).map(t => `<span class="pn-chip t">#${esc(t)}</span>`).join('')}</div>
    </article>`;
  }).join('');
  el.innerHTML = head + `<div class="pn-items ${S.view}">${items || `<div class="pn-empty">${S.q ? `Nothing matches “${esc(S.q)}”.` : 'No notes here yet.'}<button class="pn-btn" data-act="new">${IC.plus}New note</button></div>`}</div>`;
}

function renderEditorChrome(keepText) {
  const ed = $('.pn-ed', root), n = S.notes.find(x => x.path === S.cur);
  ed.classList.toggle('empty', !n);
  ed.dataset.mode = S.edMode;
  ed.classList.toggle('with-aside', S.aside && !!n);
  if (!n) { $('.pn-ed-empty', root).innerHTML = emptyState(); return; }
  const m = metaOf(n.path);
  $('.pn-crumbs', root).innerHTML = `<button class="pn-icon only-narrow" data-act="back" title="Back to the list">${IC.back}</button><span class="pn-crumb">${esc(n.folder || 'Notes')}</span>`;
  const title = $('.pn-title', root); if (document.activeElement !== title) title.value = n.title;
  $('.pn-acts', root).innerHTML = `
    <div class="pn-seg" role="group" aria-label="Editor mode">${[['write', IC.write, 'Write'], ['split', IC.split, 'Split'], ['read', IC.read, 'Read']].map(([k, ic, l]) => `<button data-edmode="${k}" aria-pressed="${S.edMode === k}" title="${l} (Ctrl+/ cycles)">${ic}</button>`).join('')}</div>
    <button class="pn-icon" data-act="link-page" title="Insert a link to the guide page you’re reading (Ctrl+Shift+L)">${IC.link}</button>
    <button class="pn-icon${m.pinned ? ' on' : ''}" data-act="pin" title="${m.pinned ? 'Unpin' : 'Pin to top'}">${IC.pin}</button>
    <button class="pn-icon" data-act="color" title="Colour label">${IC.palette}</button>
    <button class="pn-icon${S.aside ? ' on' : ''}" data-act="aside" title="Outline and backlinks">${IC.outline}</button>
    <button class="pn-icon" data-act="note-menu" title="More">${IC.more}</button>`;
  $('.pn-fmt', root).innerHTML = FMT.map(f => f[0] === 'sep' ? '<i class="sep"></i>' : `<button data-fmt="${f[0]}" title="${esc(f[1])}">${f[2]}</button>`).join('') + `<span class="pn-fmt-hint">Type <kbd>/</kbd> for more</span>`;
  if (!keepText) refreshPreview();
  renderAside(); footer();
}
function emptyState() {
  const recent = [...S.notes].sort((a, b) => b.mtime - a.mtime).slice(0, 4);
  return `<div class="pn-hello">
    <svg viewBox="0 0 210 175" class="pn-pip" aria-hidden="true"><g><path d="M30 40 q-4 -30 30 -32 h90 q34 2 30 32 v80 q2 34 -30 36 h-90 q-32 -2 -30 -36z" fill="#FBF3E2" stroke="#33261E" stroke-width="7"/><path d="M38 120 q2 22 26 26 h82 q24 -4 26 -26" fill="#E4D5B8" opacity=".7"/><circle cx="78" cy="80" r="9" fill="#33261E"/><circle cx="132" cy="80" r="9" fill="#33261E"/><path d="M92 104 q13 10 26 0" stroke="#33261E" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="62" cy="100" rx="11" ry="6" fill="#E8A49A" opacity=".7"/><ellipse cx="148" cy="100" rx="11" ry="6" fill="#E8A49A" opacity=".7"/></g></svg>
    <h3>What are we writing down?</h3>
    <div class="pn-tpls">${Object.entries(TEMPLATES).map(([k, v]) => `<button class="pn-tpl" data-template="${k}"><span class="e">${v.icon}</span><b>${esc(v.name)}</b><small>${esc(v.desc)}</small></button>`).join('')}</div>
    ${recent.length ? `<div class="pn-sh">Recent</div><div class="pn-recent">${recent.map(n => `<button data-open="${esc(n.path)}">${esc(n.title)}<small>${fmtDate(n.mtime)}</small></button>`).join('')}</div>` : ''}
  </div>`;
}
function refreshPreview() {
  if (S.edMode === 'write') return;
  const p = $('.pn-preview', root); const y = p.scrollTop;
  p.innerHTML = `<article class="pn-md">${renderMd(view.state.doc.toString())}</article>`;
  p.scrollTop = y;
}
function renderAside() {
  const a = $('.pn-aside', root); if (!S.aside || !S.cur) { a.innerHTML = ''; return; }
  const heads = []; view.state.doc.toString().split('\n').reduce((pos, l, i, arr) => { const m = /^(#{1,3})\s+(.+)/.exec(l); if (m) heads.push([m[1].length, m[2], pos]); return pos + l.length + 1; }, 0);
  const bl = backlinks(S.cur);
  const out = (S.notes.find(n => n.path === S.cur)?.links || []);
  a.innerHTML = `<div class="pn-sh">Outline</div>${heads.map(([d, t, p]) => `<button class="pn-ol" style="--d:${d}" data-goto="${p}">${esc(t)}</button>`).join('') || '<p class="pn-empty-s">Add # headings to see an outline.</p>'}
    <div class="pn-sh">Linked from</div>${bl.map(n => `<button class="pn-bl" data-open="${esc(n.path)}">${esc(n.title)}</button>`).join('') || '<p class="pn-empty-s">No notes link here yet.</p>'}
    <div class="pn-sh">Links to</div>${out.map(l => `<button class="pn-bl${findNote(l) ? '' : ' missing'}" data-wiki="${esc(l)}">${esc(l)}</button>`).join('') || '<p class="pn-empty-s">Use [[Note title]] to link.</p>'}`;
}
function footer() {
  const f = $('.pn-foot', root); if (!f || !view) return;
  const txt = view.state.doc.toString(), w = (txt.match(/\S+/g) || []).length;
  const ctx = S.ctx && S.ctx.title ? `<button class="pn-ctx" data-act="link-page" title="Link this page into the note">${IC.link}<span>Reading: ${esc(S.ctx.title)}</span></button>` : '';
  f.innerHTML = `<span>${w} words · ${Math.max(1, Math.round(w / 200))} min</span><span class="pn-save ${S.dirty ? 'dirty' : ''}"><i></i>${S.dirty ? 'Saving…' : 'Saved'}</span>${ctx}`;
}

/* =========================================================
   ACTIONS
   ========================================================= */
async function openNote(p, opts = {}) {
  if (S.cur && S.cur !== p) flush();
  const n = S.notes.find(x => x.path === p); if (!n) return;
  S.cur = p; S.dirty = false;
  const text = await api.notes('read', p);
  S.text = text;
  view.setState(newState(text));
  if (S.layout === 'narrow') S.pane = 'editor';
  saveUI(); renderList(); renderEditorChrome(); applyLayout();
  if (opts.focusTitle) { const t = $('.pn-title', root); t.focus(); t.select(); }
  else if (opts.focus !== false && S.edMode !== 'read') view.focus();
}
function onEdit(text) {
  if (text === S.text) return;
  S.dirty = true; lastLocalEdit = Date.now();
  clearTimeout(saveTimer); saveTimer = setTimeout(flush, 450);
  clearTimeout(onEdit.t); onEdit.t = setTimeout(() => { refreshPreview(); renderAside(); }, 160);
}
async function flush() {
  clearTimeout(saveTimer);
  if (!S.cur || !view) return;
  const text = view.state.doc.toString();
  if (text === S.text && !S.dirty) return;
  const p = S.cur;
  S.text = text;
  const info = await api.notes('write', p, text);
  const i = S.notes.findIndex(n => n.path === p);
  if (i >= 0) S.notes[i] = { ...S.notes[i], ...info, text };
  S.dirty = false; footer(); renderList(); renderSide();
}
async function newNote(tplKey = 'blank', folder) {
  flush();
  const tpl = TEMPLATES[tplKey] || TEMPLATES.blank;
  const fo = folder ?? (S.filter.kind === 'folder' ? S.filter.value : (tplKey === 'error' && S.folders.includes('Compiler Errors') ? 'Compiler Errors' : tplKey === 'chapter' && S.folders.includes('Rust Book') ? 'Rust Book' : S.folders.includes('Inbox') ? 'Inbox' : ''));
  const n = await api.notes('create', fo, tpl.title(), tpl.body());
  if (S.filter.kind === 'trash' || (S.filter.kind === 'folder' && S.filter.value !== fo) || S.filter.kind === 'tag' || S.filter.kind === 'pinned' || S.filter.kind === 'cards') S.filter = { kind: 'all', value: '' };
  S.q = '';
  await refresh(true);
  await openNote(n.path, { focusTitle: true });
}
async function renameCurrent(title) {
  const n = S.notes.find(x => x.path === S.cur); if (!n || !title.trim() || title.trim() === n.title) { renderEditorChrome(true); return; }
  await flush();
  const r = await api.notes('rename', S.cur, title.trim());
  S.cur = r.path; saveUI(); await refresh(true);
}
async function setMeta(patch) { S.meta = await api.notes('setMeta', S.cur, patch); renderAll(true); }
function followHref(h) {
  if (/^pip:/.test(h)) { const r = h.slice(4); if (S.mode === 'dock') location.hash = r; else api.openRoute(r); return; }
  if (/^wiki:/.test(h)) return openWiki(decodeURIComponent(h.slice(5)));
  if (/^https?:/i.test(h)) window.open(h, '_blank', 'noopener');
}
async function openWiki(title) {
  const n = findNote(title);
  if (n) return openNote(n.path);
  const cur = S.notes.find(x => x.path === S.cur);
  const c = await api.notes('create', cur ? cur.folder : 'Inbox', title.trim(), `# ${title.trim()}\n\n`);
  await refresh(true); openNote(c.path);
  toast('Created “' + title.trim() + '”');
}
function setEdMode(m) { S.edMode = m; saveUI(); renderEditorChrome(true); refreshPreview(); if (m !== 'read') view.focus(); }

/* ---------- clip from the guide ---------- */
async function clip(c) {
  const quote = c.text.trim().split('\n').map(l => '> ' + l).join('\n');
  const block = `\n${quote}\n> — [${c.title}](pip:${c.route})\n\n`;
  if (!S.cur) {
    let n = S.notes.find(x => x.title === 'Clippings');
    if (!n) { const made = await api.notes('create', S.folders.includes('Inbox') ? 'Inbox' : '', 'Clippings', '# Clippings\nBits I saved while reading. #clippings\n'); await refresh(true); n = S.notes.find(x => x.path === made.path); }
    await openNote(n.path, { focus: false });
  }
  const end = view.state.doc.length;
  view.dispatch({ changes: { from: end, insert: block }, selection: { anchor: end + block.length }, scrollIntoView: true });
  toast('Clipped into “' + (S.notes.find(x => x.path === S.cur)?.title || 'note') + '”');
}

/* ---------- menus, dialogs, review ---------- */
function closePop() { root.querySelectorAll('.pn-pop').forEach(p => p.remove()); }
function pop(anchor, html, cls = '') {
  closePop();
  const p = document.createElement('div'); p.className = 'pn-pop ' + cls; p.innerHTML = html;
  root.appendChild(p);
  const r = anchor.getBoundingClientRect(), R = root.getBoundingClientRect();
  const x = Math.min(r.left - R.left, R.width - p.offsetWidth - 8), y = r.bottom - R.top + 6;
  p.style.left = Math.max(8, x) + 'px'; p.style.top = (y + p.offsetHeight > R.height ? Math.max(8, r.top - R.top - p.offsetHeight - 6) : y) + 'px';
  return p;
}
function modal(html, cls = '') {
  closePop();
  const m = document.createElement('div'); m.className = 'pn-modal-wrap'; m.innerHTML = `<div class="pn-modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  root.appendChild(m); m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); });
  return m;
}
function quickSwitcher() {
  const m = modal(`<label class="pn-search big">${IC.search}<input id="pnQs" placeholder="Jump to a note, or type a new title…" autocomplete="off"></label><div class="pn-qs"></div><p class="pn-hint"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Shift+Enter</kbd> create</p>`, 'qs');
  const inp = $('#pnQs', m), box = $('.pn-qs', m); let sel = 0, hits = [];
  const draw = () => {
    const q = inp.value.toLowerCase().trim();
    hits = S.notes.map(n => { const t = n.title.toLowerCase(); let sc = !q ? 1 : t === q ? 100 : t.startsWith(q) ? 50 : t.includes(q) ? 30 : (n.text || '').toLowerCase().includes(q) ? 5 : 0; return [sc + n.mtime / 1e13, n]; }).filter(x => x[0] >= 1).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]);
    sel = Math.min(sel, Math.max(0, hits.length - 1));
    box.innerHTML = hits.map((n, i) => `<button class="${i === sel ? 'on' : ''}" data-open="${esc(n.path)}"><b>${esc(n.title)}</b><small>${esc(n.folder)} · ${fmtDate(n.mtime)}</small></button>`).join('') + (q ? `<button class="new${hits.length ? '' : ' on'}" data-create="${esc(inp.value.trim())}">${IC.plus}<b>Create “${esc(inp.value.trim())}”</b></button>` : '');
  };
  inp.addEventListener('input', () => { sel = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, hits.length - 1); draw(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
    if (e.key === 'Escape') m.remove();
    if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey || !hits.length) { if (inp.value.trim()) { m.remove(); openWiki(inp.value.trim()); } } else { m.remove(); openNote(hits[sel].path); } }
  });
  box.addEventListener('click', e => { const b = e.target.closest('[data-create]'); if (b) { m.remove(); openWiki(b.dataset.create); } });
  draw(); inp.focus();
}
function templatesDialog() {
  modal(`<h3>Start from a template</h3><div class="pn-tpls">${Object.entries(TEMPLATES).map(([k, v]) => `<button class="pn-tpl" data-template="${k}"><span class="e">${v.icon}</span><b>${esc(v.name)}</b><small>${esc(v.desc)}</small></button>`).join('')}</div>${S.ctx?.title ? `<p class="pn-hint">“Chapter notes” links to <b>${esc(S.ctx.title)}</b>, the page open in the guide.</p>` : ''}`, 'tpl');
}
let rv = null;
function review() {
  const due = dueCards();
  if (!due.length) { toast(allCards().length ? 'Nothing due. Come back later!' : 'Write a line like “question :: answer” to make a card'); return; }
  rv = { list: due.sort(() => Math.random() - .5).slice(0, 25), i: 0, shown: false, right: 0 };
  modal('<div class="pn-rv"></div>', 'review'); drawReview();
}
function drawReview() {
  const box = root.querySelector('.pn-rv'); if (!box) return;
  if (rv.i >= rv.list.length) { box.innerHTML = `<div class="pn-rv-done"><span class="big">🦀</span><h3>Deck done!</h3><p>${rv.right} of ${rv.list.length} remembered. Pinch is proud of you.</p><button class="pn-btn" data-act="close-modal">Back to notes</button></div>`; return; }
  const c = rv.list[rv.i];
  box.innerHTML = `<div class="pn-rv-top"><span>Card ${rv.i + 1} of ${rv.list.length}</span><button class="pn-link" data-open="${esc(c.note.path)}" data-close="1">from “${esc(c.note.title)}”</button><button class="pn-icon" data-act="close-modal" title="Stop">${IC.close}</button></div>
    <div class="pn-rv-card${rv.shown ? ' flip' : ''}"><div class="q pn-md">${renderMd(c.q)}</div>${rv.shown ? `<hr><div class="a pn-md">${renderMd(c.a)}</div>` : ''}</div>
    ${rv.shown ? `<div class="pn-rv-btns">${[['again', 'Again', '1'], ['hard', 'Hard', '2'], ['good', 'Good', '3'], ['easy', 'Easy', '4']].map(([k, l, key]) => `<button class="pn-grade g-${k}" data-grade="${k}"><b>${l}</b><small>${nextLabel(c, k)}</small><kbd>${key}</kbd></button>`).join('')}</div>` : `<button class="pn-btn big" data-act="show-answer">Show answer <kbd>Space</kbd></button>`}`;
}
function schedule(s, g) {
  s = s ? { ...s } : { iv: 0, ease: 2.5, reps: 0 };
  const day = 864e5;
  if (g === 'again') { s.reps = 0; s.iv = 0; s.ease = Math.max(1.3, s.ease - .2); s.due = Date.now() + 10 * 60e3; return s; }
  if (g === 'hard') { s.iv = Math.max(1, (s.iv || 1) * 1.2); s.ease = Math.max(1.3, s.ease - .15); }
  if (g === 'good') s.iv = s.reps === 0 ? 1 : s.reps === 1 ? 3 : s.iv * s.ease;
  if (g === 'easy') { s.iv = s.reps === 0 ? 4 : s.iv * s.ease * 1.3; s.ease += .15; }
  s.reps++; s.due = Date.now() + s.iv * day; return s;
}
function nextLabel(c, g) { const s = schedule(c.s, g), d = (s.due - Date.now()) / 864e5; return d < 1 ? '10 min' : Math.round(d) + (Math.round(d) === 1 ? ' day' : ' days'); }
async function grade(g) {
  const c = rv.list[rv.i], s = schedule(c.s, g);
  S.cards[c.id] = s; await api.notes('setCard', c.id, s);
  if (g !== 'again') rv.right++; else rv.list.push({ ...c, s });
  rv.i++; rv.shown = false; drawReview(); renderSide();
}

function toast(msg) {
  let t = $('.pn-toast', root); if (!t) { t = document.createElement('div'); t.className = 'pn-toast'; root.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

/* =========================================================
   LAYOUT — three panes when wide, one pane when narrow
   ========================================================= */
function applyLayout() {
  const w = root.clientWidth;
  S.layout = w >= 1100 ? 'wide' : w >= 640 ? 'mid' : 'narrow';
  root.dataset.layout = S.layout;
  root.dataset.pane = S.layout === 'narrow' ? (S.cur ? S.pane : 'list') : '';
  root.classList.toggle('drawer', S.drawer && S.layout !== 'wide');
  root.classList.toggle('focus', S.focus);
}

/* =========================================================
   EVENTS
   ========================================================= */
function bind() {
  root.addEventListener('click', async e => {
    const el = e.target.closest('button,[data-open],a,input[type=checkbox]'); if (!el) { if (!e.target.closest('.pn-pop')) closePop(); return; }
    const d = el.dataset;
    if (el.tagName === 'A') {
      const h = el.getAttribute('href') || '';
      if (/^(pip|wiki):/.test(h)) { e.preventDefault(); followHref(h); }
      return;
    }
    if (el.matches('.pn-md input[type=checkbox][data-task]')) { toggleTask(+d.task); return; }
    if (d.copy != null) { navigator.clipboard.writeText(d.copy).then(() => { el.textContent = 'Copied'; setTimeout(() => el.textContent = 'Copy', 1200); }); return; }
    if (d.close) root.querySelector('.pn-modal-wrap')?.remove();
    if (d.open) { closePop(); S.drawer = false; return openNote(d.open); }
    if (d.nf) { S.filter = { kind: d.nf, value: d.value || "" }; S.drawer = false; if (d.nf === "trash") S.trash = await api.notes('listTrash'); saveUI(); renderSide(); renderList(); applyLayout(); return; }
    if (d.view) { S.view = d.view; saveUI(); return renderList(); }
    if (d.sort) { S.sort = d.sort; saveUI(); return renderList(); }
    if (d.edmode) return setEdMode(d.edmode);
    if (d.fmt) { const f = FMT.find(x => x[0] === d.fmt); if (S.edMode === 'read') setEdMode('write'); f[3](view); return; }
    if (d.template) { root.querySelector('.pn-modal-wrap')?.remove(); return newNote(d.template); }
    if (d.restore) { const r = await api.notes('restore', d.restore); S.trash = await api.notes('listTrash'); await refresh(true); toast('Restored to ' + (r.path.split('/').slice(0, -1).join('/') || 'top level')); return; }
    if (d.goto) { const p = +d.goto; if (S.edMode === 'read') setEdMode('split'); view.dispatch({ selection: { anchor: p }, effects: EditorView.scrollIntoView(p, { y: 'start', yMargin: 20 }) }); view.focus(); return; }
    if (d.wiki) return openWiki(d.wiki);
    if (d.grade) return grade(d.grade);
    if (d.color != null) { closePop(); return setMeta({ color: d.color === 'none' ? null : d.color }); }
    if (d.move != null) { closePop(); await flush(); const r = await api.notes('move', S.cur, d.move); S.cur = r.path; saveUI(); await refresh(true); toast('Moved to ' + (d.move || 'top level')); return; }
    if (d.folderMenu) {
      const fo = d.folderMenu;
      pop(el, `<button data-act="rename-folder" data-f="${esc(fo)}">Rename notebook</button><button data-act="new-in-folder" data-f="${esc(fo)}">New note here</button><button class="danger" data-act="delete-folder" data-f="${esc(fo)}">Delete notebook…</button>`);
      return;
    }
    if (d.act && d.act !== 'drawer' && S.drawer) { S.drawer = false; applyLayout(); }
    switch (d.act) {
      case 'new': return newNote('blank');
      case 'templates': return templatesDialog();
      case 'review': return review();
      case 'show-answer': rv.shown = true; return drawReview();
      case 'close-modal': root.querySelector('.pn-modal-wrap')?.remove(); return;
      case 'open-folder': return api.openNotesFolder();
      case 'drawer': S.drawer = !S.drawer; return applyLayout();
      case 'back': flush(); S.pane = 'list'; return applyLayout();
      case 'pin': return setMeta({ pinned: !metaOf(S.cur).pinned });
      case 'aside': S.aside = !S.aside; saveUI(); return renderEditorChrome(true);
      case 'link-page': { const t = pageLinkText(); if (!t) return toast('Open a page in the guide first'); if (S.edMode === 'read') setEdMode('write'); view.dispatch(view.state.replaceSelection(t)); view.focus(); return; }
      case 'color': pop(el, `<div class="pn-swatches">${Object.entries(COLORS).map(([k, [l, c]]) => `<button data-color="${k}" title="${l}" style="--sw:${c}" class="${(metaOf(S.cur).color || 'none') === k ? 'on' : ''}"></button>`).join('')}</div>`); return;
      case 'note-menu': pop(el, `<div class="pn-pop-h">Move to</div>${['', ...S.folders].map(f => `<button data-move="${esc(f)}">${IC.folder}${esc(f || 'Top level')}</button>`).join('')}<hr><button data-act="copy-md">Copy as Markdown</button><button data-act="focus">${S.focus ? 'Leave focus mode' : 'Focus mode'}</button><button data-act="open-folder">Show in notes folder</button><hr><button class="danger" data-act="trash">${IC.trash}Move to trash</button>`); return;
      case 'copy-md': closePop(); navigator.clipboard.writeText(view.state.doc.toString()); return toast('Copied the whole note');
      case 'focus': closePop(); S.focus = !S.focus; return applyLayout();
      case 'trash': { closePop(); await flush(); const t = S.notes.find(x => x.path === S.cur)?.title; await api.notes('trash', S.cur); S.cur = null; saveUI(); await refresh(); return toast('“' + t + '” moved to the trash'); }
      case 'empty-ask': $('#pnEmptyArea', root).innerHTML = `<span>Delete ${S.trash.length} note${S.trash.length === 1 ? '' : 's'} for good? This can’t be undone.</span><button class="pn-btn danger small" data-act="empty-yes">Delete forever</button><button class="pn-btn ghost small" data-act="empty-no">Keep them</button>`; return;
      case 'empty-yes': await api.notes('emptyTrash'); S.trash = []; renderList(); return toast('Trash emptied');
      case 'empty-no': return renderList();
      case 'new-folder': { const p = pop(el, `<form class="pn-form"><input name="n" placeholder="Notebook name" autofocus><button class="pn-btn small">Add</button></form>`); p.querySelector('input').focus(); p.querySelector('form').onsubmit = async ev => { ev.preventDefault(); const v = p.querySelector('input').value.trim(); if (!v) return; const f = await api.notes('createFolder', v); closePop(); S.filter = { kind: 'folder', value: f }; await refresh(true); }; return; }
      case 'rename-folder': { const fo = d.f; const p = pop(el, `<form class="pn-form"><input value="${esc(fo.split('/').pop())}"><button class="pn-btn small">Rename</button></form>`); const i = p.querySelector('input'); i.focus(); i.select(); p.querySelector('form').onsubmit = async ev => { ev.preventDefault(); try { const nf = await api.notes('renameFolder', fo, i.value); if (S.cur && S.cur.startsWith(fo + '/')) S.cur = nf + S.cur.slice(fo.length); if (S.filter.value === fo) S.filter.value = nf; closePop(); await refresh(true); } catch (err) { toast(String(err.message || err).replace(/^.*Error: /, '')); } }; return; }
      case 'new-in-folder': closePop(); return newNote('blank', d.f);
      case 'delete-folder': { const fo = d.f, n = S.notes.filter(x => x.folder === fo || x.folder.startsWith(fo + '/')).length; const p = pop(el, `<p class="pn-pop-msg">Delete “${esc(fo)}”? Its ${n} note${n === 1 ? '' : 's'} go to the trash, so you can restore them.</p><button class="danger" data-act="delete-folder-yes" data-f="${esc(fo)}">Delete notebook</button><button data-act="close-pop">Cancel</button>`); return; }
      case 'delete-folder-yes': { closePop(); const fo = d.f; if (S.cur && (S.cur.startsWith(fo + '/'))) S.cur = null; await api.notes('deleteFolder', fo); if (S.filter.value === fo) S.filter = { kind: 'all', value: '' }; await refresh(); return toast('Notebook deleted; notes are in the trash'); }
      case 'close-pop': return closePop();
      case 'popout': await flush(); return api.popOut(S.cur);
      case 'popin': await flush(); return api.popIn(S.cur);
      case 'dock-close': await flush(); return window.dispatchEvent(new CustomEvent('pipnotes-close'));
    }
  });
  root.addEventListener('input', e => { if (e.target.id === 'pnSearch') { S.q = e.target.value; renderList(); } });
  root.addEventListener('keydown', e => {
    if (e.target.classList.contains('pn-title')) { if (e.key === 'Enter') { e.preventDefault(); view.focus(); } if (e.key === 'Escape') { e.target.value = S.notes.find(x => x.path === S.cur)?.title || ''; view.focus(); } }
    if (e.target.matches('.pn-item') && e.key === 'Enter') openNote(e.target.dataset.open);
  });
  root.addEventListener('focusout', e => { if (e.target.classList?.contains('pn-title')) renameCurrent(e.target.value); });
  // drag a note card onto a notebook to move it
  root.addEventListener('dragstart', e => { const it = e.target.closest?.('.pn-item[data-open]'); if (it) e.dataTransfer.setData('text/pip-note', it.dataset.open); });
  root.addEventListener('dragover', e => { const f = e.target.closest?.('[data-drop]'); if (f && e.dataTransfer.types.includes('text/pip-note')) { e.preventDefault(); f.classList.add('drop'); } });
  root.addEventListener('dragleave', e => e.target.closest?.('[data-drop]')?.classList.remove('drop'));
  root.addEventListener('drop', async e => { const f = e.target.closest?.('[data-drop]'); const p = e.dataTransfer.getData('text/pip-note'); if (!f || !p) return; e.preventDefault(); f.classList.remove('drop'); if (p === S.cur) await flush(); const r = await api.notes('move', p, f.dataset.drop); if (p === S.cur) S.cur = r.path; await refresh(true); toast('Moved to ' + f.dataset.drop); });

  // global keys while the notes app has focus (or always, in the pop-out window)
  const keys = e => {
    if (S.mode === 'dock' && !root.contains(document.activeElement) && !root.matches(':hover')) return;
    const mod = e.ctrlKey || e.metaKey;
    const rvOpen = root.querySelector('.pn-rv');
    if (rvOpen) {
      if (e.key === ' ' && !rv.shown) { rv.shown = true; drawReview(); e.preventDefault(); return; }
      if (rv.shown && ['1', '2', '3', '4'].includes(e.key)) { grade(['again', 'hard', 'good', 'easy'][+e.key - 1]); e.preventDefault(); return; }
      if (e.key === 'Escape') { root.querySelector('.pn-modal-wrap')?.remove(); return; }
    }
    if (e.key === 'Escape') { closePop(); root.querySelector('.pn-modal-wrap')?.remove(); if (S.focus) { S.focus = false; applyLayout(); } }
    if (!mod) return;
    const k = e.key.toLowerCase();
    if (k === 'n' && !e.shiftKey && !e.altKey) { e.preventDefault(); newNote('blank'); }
    else if (k === 'p' && !e.shiftKey) { e.preventDefault(); quickSwitcher(); }
    else if (k === 'o' && !e.shiftKey) { e.preventDefault(); quickSwitcher(); }
    else if (k === 'f' && e.shiftKey) { e.preventDefault(); S.filter = { kind: 'all', value: '' }; if (S.layout === 'narrow') { S.pane = 'list'; } renderSide(); renderList(); applyLayout(); $('#pnSearch', root)?.focus(); }
    else if (k === '/') { e.preventDefault(); setEdMode({ write: 'split', split: 'read', read: 'write' }[S.edMode]); }
    else if (k === 'r' && e.shiftKey) { e.preventDefault(); review(); }
    else if (k === '.' ) { e.preventDefault(); S.focus = !S.focus; applyLayout(); }
  };
  document.addEventListener('keydown', keys, true);
  new ResizeObserver(() => applyLayout()).observe(root);

  // keep in sync with the other window, and with edits made in VS Code / Obsidian
  api.onNotesChanged(async msg => {
    if (msg.by === S.me) return;
    if (msg.op === 'rename' && msg.path === S.cur && msg.result) S.cur = msg.result.path;
    if ((msg.op === 'move') && msg.path === S.cur && msg.result) S.cur = msg.result.path;
    if (msg.op === 'trash' && msg.path === S.cur) { S.cur = null; view.setState(newState('')); }
    const cur = S.cur;
    await refresh(true);
    if (cur && S.cur === cur && Date.now() - lastLocalEdit > 1500 && !S.dirty) {
      const text = await api.notes('read', cur);
      if (text !== view.state.doc.toString()) {
        const sel = Math.min(view.state.selection.main.head, text.length);
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: sel } });
        S.text = text; S.dirty = false; refreshPreview(); footer();
      }
    }
  });
  window.addEventListener('beforeunload', () => flush());
}
function toggleTask(i) {
  // the i-th task checkbox in the rendered note maps to the i-th "- [ ]" line outside code
  let n = -1, inFence = false; const lines = view.state.doc.toString().split('\n'); let pos = 0;
  for (const l of lines) {
    if (/^\s*```/.test(l)) inFence = !inFence;
    const m = !inFence && /^(\s*[-*+] \[)( |x|X)(\])/.exec(l);
    if (m && ++n === i) { const at = pos + m[1].length; view.dispatch({ changes: { from: at, to: at + 1, insert: m[2] === ' ' ? 'x' : ' ' } }); refreshPreview(); return; }
    pos += l.length + 1;
  }
}

/* =========================================================
   MOUNT
   ========================================================= */
function frame(mode) {
  const bar = mode === 'window'
    ? `<header class="pn-tb" id="pnTb">
        <div class="lights"><button class="light close" data-win="close" title="Close" aria-label="Close"><svg viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="#4D0000" stroke-width="1.6" stroke-linecap="round"/></svg></button><button class="light min" data-win="min" title="Minimise" aria-label="Minimise"><svg viewBox="0 0 10 10"><path d="M2 5h6" stroke="#995700" stroke-width="1.7" stroke-linecap="round"/></svg></button><button class="light max" data-win="max" title="Maximise" aria-label="Maximise"><svg viewBox="0 0 10 10"><path d="M2.6 6.8V2.6h4.2zM7.4 3.2v4.2H3.2z" fill="#006500"/></svg></button></div>
        <img src="logo.svg" alt=""><b class="pn-brand">Pip’s Notes</b><span class="pn-tb-ctx" id="pnTbCtx"></span><span class="gap"></span>
        <div class="pn-tb-ctl">
          <label class="pn-op" title="Window opacity (Ctrl+Shift+↑ / ↓)"><svg viewBox="0 0 24 24"><path d="M12 3c4 5 7 8.5 7 12a7 7 0 0 1-14 0c0-3.5 3-7 7-12z" fill="var(--teal)" stroke="var(--edge)" stroke-width="2.2" stroke-linejoin="round"/></svg><input id="pnOpacity" type="range" min="25" max="100" step="5" value="100" aria-label="Window opacity"><output id="pnOpOut">100%</output></label>
          <button class="pn-icon" id="pnPin" aria-pressed="false" title="Keep on top (Ctrl+Shift+P)">${IC.pin}</button>
          <button class="pn-icon" data-act="popin" title="Dock back into the guide">${IC.popin}</button>
        </div></header>`
    : `<header class="pn-dockbar"><b class="pn-brand">Pip’s Notes</b><span class="gap"></span><button class="pn-icon" data-act="popout" title="Pop out into its own window (Ctrl+Alt+N from anywhere)">${IC.popout}</button><button class="pn-icon" data-act="dock-close" title="Close notes (Ctrl+Shift+N)">${IC.close}</button></header>`;
  return `${bar}<div class="pn-body">
    <aside class="pn-side" aria-label="Notebooks"></aside>
    <section class="pn-list" aria-label="Notes"></section>
    <section class="pn-ed" aria-label="Editor">
      <div class="pn-ed-empty"></div>
      <div class="pn-ed-in">
        <div class="pn-ed-top"><div class="pn-crumbs"></div><div class="pn-acts"></div></div>
        <input class="pn-title" aria-label="Note title" spellcheck="true">
        <div class="pn-fmt" role="toolbar" aria-label="Formatting"></div>
        <div class="pn-ed-body"><div class="pn-cm"></div><div class="pn-preview" aria-label="Preview"></div><aside class="pn-aside"></aside></div>
        <footer class="pn-foot"></footer>
      </div>
    </section>
    <div class="pn-scrim" data-act="drawer"></div>
  </div>`;
}
function windowControls() {
  const slider = $('#pnOpacity', root), out = $('#pnOpOut', root), pin = $('#pnPin', root);
  const showOp = o => { const p = Math.round(o * 100); slider.value = p; out.textContent = p + '%'; slider.style.setProperty('--fill', ((p - 25) / 75 * 100) + '%'); };
  const show = s => { showOp(s.opacity); pin.setAttribute('aria-pressed', String(s.pinned)); pin.classList.toggle('on', s.pinned); };
  api.getState().then(show); api.onState(show);
  slider.addEventListener('input', () => { showOp(slider.value / 100); api.setOpacity(slider.value / 100); });
  slider.addEventListener('wheel', e => { e.preventDefault(); const v = Math.min(100, Math.max(25, +slider.value + (e.deltaY < 0 ? 5 : -5))); showOp(v / 100); api.setOpacity(v / 100); }, { passive: false });
  pin.addEventListener('click', () => api.setPinned(pin.getAttribute('aria-pressed') !== 'true').then(show));
  root.querySelectorAll('[data-win]').forEach(b => b.addEventListener('click', () => ({ close: () => { flush(); api.close(); }, min: api.minimize, max: api.toggleMaximize })[b.dataset.win]()));
  api.onFocus(f => $('#pnTb', root).classList.toggle('blurred', !f));
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey && e.shiftKey)) return;
    if (e.key === 'P' || e.key === 'p') { e.preventDefault(); pin.click(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = Math.min(100, Math.max(25, +slider.value + (e.key === 'ArrowUp' ? 10 : -10))); showOp(v / 100); api.setOpacity(v / 100); }
  });
  const theme = v => { if (!v) return; for (const k in v) document.documentElement.style.setProperty(k, v[k]); };
  api.getTheme().then(theme); api.onTheme(theme);
  api.onClip(clip);
  api.onNotesOpen(p => openNote(p));
}
function setContext(c) {
  S.ctx = c; footer();
  const el = $('#pnTbCtx', root); if (el) el.textContent = c && c.title ? '· ' + c.title : '';
}

window.PipNotes = {
  async mount(el, mode) {
    root = el; S.mode = mode; loadUI();
    root.classList.add('pn'); root.dataset.mode = mode;
    root.innerHTML = frame(mode);
    view = makeEditor($('.pn-cm', root));
    bind();
    if (mode === 'window') windowControls();
    S.me = await api.whoami();
    setContext(await api.getContext());
    api.onContext(setContext);
    applyLayout();
    await refresh();
    const want = new URLSearchParams(location.search).get('open') || S.cur;
    if (want && S.notes.some(n => n.path === want)) await openNote(want, { focus: false }); else { S.cur = null; renderAll(); }
  },
  open(p) { if (p && S.notes.some(n => n.path === p)) openNote(p); },
  clip, setContext, flush,
  current: () => S.cur,
  focus() { (S.cur ? view : $('#pnSearch', root))?.focus(); }
};
