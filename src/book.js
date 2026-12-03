/* =========================================================
   THE RUST BOOK — the whole of "The Rust Programming Language"
   read inside Pip's office. Each Book chapter happens in the room
   that teaches the same topic, so it borrows that room's theme.
   Loaded before the guide script; everything here runs at call time.
   ========================================================= */
const BK = (window.BOOK && window.BOOK.pages) || [];
const BK_IDX = Object.fromEntries(BK.map((p, i) => [p.slug, i]));
const BK_XP = 5;
const BK_CHAPTERS = (() => {
  // Group pages: front matter, then one group per numbered chapter.
  const out = [{ key: 'front', num: '', title: 'Front matter', pages: [] }];
  for (const p of BK) {
    if (!p.num) { out[0].pages.push(p); continue; }
    const top = p.num.split('.')[0];
    let g = out.find(x => x.key === top);
    if (!g) { g = { key: top, num: top, title: p.title, slug: p.slug, pages: [] }; out.push(g); }
    g.pages.push(p);
  }
  return out;
})();

function BOOK_ITEMS() {
  const pages = BK.map(p => ({ id: 'bk-' + p.slug, xp: BK_XP, book: true }));
  // chapter quizzes (src/book-quiz.js) are worth XP too
  const quiz = typeof BK_QUIZ === 'undefined' ? [] : Object.keys(BK_QUIZ).map(n => ({ id: 'bkq-' + n, xp: BK_QUIZ_XP, book: true }));
  return pages.concat(quiz);
}
function bookRead() { return BK.filter(p => state.done['bk-' + p.slug]).length; }
function bookChapterOf(p) { return BK_CHAPTERS.find(g => g.pages.includes(p)); }

/* ---------- routes: #book, #book-<slug>, #book-<slug>~<anchor> ---------- */
function isBookRoute(r) { return r === 'book' || (r.startsWith('book-') && BK_IDX[bookSlug(r)] != null); }
function bookSlug(r) { return r.slice(5).split('~')[0]; }
function bookPage(r) { return r === 'book' ? null : BK[BK_IDX[bookSlug(r)]]; }
function bookTitle(r) { const p = bookPage(r); return p ? p.title : 'The Rust Book'; }

/* ---------- which room each chapter is read in ---------- */
const BK_ROOM = {
  1: 'cargo', 2: 'cargo', 3: 'basics', 4: 'ownership', 5: 'structs', 6: 'enums', 7: 'modules', 8: 'collections',
  9: 'errors', 10: 'generics', 11: 'testing', 12: 'cli', 13: 'iterators', 14: 'ecosystem', 15: 'smartptrs',
  16: 'concurrency', 17: 'async', 18: 'advtraits', 19: 'flow', 20: 'unsafe', 21: 'web', 22: 'library'
};
const BK_ROOM_SECTION = {
  '3.5': 'flow', '4.2': 'borrowing', '4.3': 'borrowing', '10.2': 'traits', '10.3': 'lifetimes',
  '20.2': 'advtraits', '20.3': 'advtypes', '20.4': 'advtypes', '20.5': 'macros'
};
function bookRoomFor(p) {
  if (!p) return 'library';
  if (!p.num) return 'library';
  return BK_ROOM_SECTION[p.num] || BK_ROOM[p.num.split('.')[0]] || 'library';
}
function bookRoom(route) { return isBookRoute(route) ? bookRoomFor(bookPage(route)) : null; }
function bookTier(room) { const c = typeof CHAP !== 'undefined' && CHAP[room]; return c ? Math.max(c.tier, 0) : 1; }

/* ---------- links in the rest of the guide that point at the Book open it here ---------- */
function bookLinkFor(url) {
  const m = /^https:\/\/doc\.rust-lang\.org\/(?:stable\/)?book\/?([a-z0-9-]*)(?:\.html)?(?:#([\w-]+))?$/i.exec(url || '');
  if (!m) return null;
  const slug = m[1] || '';
  if (!slug || slug === 'index' || slug === 'title-page') return '#book';
  if (BK_IDX[slug] == null) return null;
  return '#book-' + slug + (m[2] ? '~b-' + m[2] : '');
}
function bookLink(url) {
  const h = bookLinkFor(url);
  return h ? `href="${h}"` : `href="${url}" target="_blank" rel="noopener"`;
}

/* ---------- turning one mdBook page into a page of Pip's Book ---------- */
const BK_CACHE = {};
const BK_STICKER = {
  does_not_compile: ['Won’t compile', 'stern', 'Pinch says: this code does not compile, on purpose.'],
  panics: ['Panics', 'panic', 'Pip says: this code panics when it runs.'],
  not_desired_behavior: ['Not what we want', 'worried', 'Pip says: this compiles, but does the wrong thing.']
};
function bkSticker(kind) {
  const [, mood] = BK_STICKER[kind];
  if (mood === 'stern') return `<svg viewBox="-110 -100 220 160" aria-hidden="true">${crabBody('stern')}</svg>`;
  return pip(mood, mood === 'worried');
}
function bkLinesSplit(codeEl) {
  // mdBook marks lines readers don't need with <span class="boring">. Keep them, but fold them away.
  const SENT = '\u0001';
  codeEl.querySelectorAll('.boring').forEach(b => {
    b.textContent = b.textContent.split('\n').map((l, i, a) => (i === a.length - 1 && l === '') ? l : SENT + l).join('\n');
  });
  let lines = codeEl.textContent.replace(/\n$/, '').split('\n');
  return lines.map(l => l.startsWith(SENT) ? { t: l.slice(1), boring: true } : { t: l, boring: false });
}
function bkCode(pre, fileName) {
  const code = pre.querySelector('code') || pre;
  const cls = (code.className || '').split(/\s+/);
  const lang = (cls.find(c => c.startsWith('language-')) || 'language-text').slice(9);
  const isRust = lang === 'rust';
  const lines = bkLinesSplit(code);
  const full = lines.map(l => l.t).join('\n');
  const kind = ['does_not_compile', 'panics', 'not_desired_behavior'].find(k => cls.includes(k)) || (cls.includes('should_panic') ? 'panics' : null);
  let body = '';
  if (isRust) {
    // highlight runs of visible / folded lines together so multi-line strings stay intact
    let i = 0;
    while (i < lines.length) {
      const b = lines[i].boring; let j = i;
      while (j < lines.length && lines[j].boring === b) j++;
      const chunk = lines.slice(i, j).map(l => l.t).join('\n') + (j < lines.length ? '\n' : '');
      body += b ? `<span class="boring">${hl(chunk)}</span>` : hl(chunk);
      i = j;
    }
  } else body = esc(full);
  const hasBoring = lines.some(l => l.boring);
  const runnable = isRust && !cls.includes('noplayground') && !cls.includes('ignore') ;
  const edition = (cls.find(c => /^edition\d{4}$/.test(c)) || 'edition2024').slice(7);
  const play = isRust && !cls.includes('noplayground')
    ? `<a class="play" href="https://play.rust-lang.org/?version=stable&amp;mode=debug&amp;edition=${edition}&amp;code=${encodeURIComponent(full)}" target="_blank" rel="noopener" title="Open in the Rust Playground">${runnable ? 'Run ▸' : 'Playground'}</a>` : '';
  const label = fileName || (lang === 'console' ? 'terminal' : lang);
  const tag = kind ? `<span class="bk-kind ${kind}" title="${esc(BK_STICKER[kind][2])}">${BK_STICKER[kind][0]}</span>` : '';
  const eye = hasBoring ? `<button class="bk-eye" aria-pressed="false" title="Show the lines the Book hides">⋯ hidden lines</button>` : '';
  const sticker = kind ? `<div class="bk-sticker ${kind}" title="${esc(BK_STICKER[kind][2])}">${bkSticker(kind)}</div>` : '';
  return `<div class="code bk-code${kind ? ' has-sticker' : ''}${lang === 'console' ? ' bk-term' : ''}"><div class="bar-top"><i></i><i></i><i></i><span class="lbl">${esc(label)}</span>${tag}<span class="sp"></span>${eye}${play}<button class="copy" data-copy="${esc(full)}">Copy</button></div><pre><code>${body}</code></pre>${sticker}</div>`;
}
function bkHref(href) {
  if (!href) return null;
  if (href.startsWith('#')) return { scroll: 'b-' + href.slice(1) };
  if (/^(https?:|mailto:)/i.test(href)) return { ext: href };
  const m = /^(?:\.\/)?([a-z0-9-]+)\.html(?:#(.+))?$/i.exec(href);
  if (m && BK_IDX[m[1]] != null) return { route: '#book-' + m[1] + (m[2] ? '~b-' + m[2] : '') };
  if (m && (m[1] === 'index' || m[1] === 'title-page')) return { route: '#book' };
  // ../std/..., ../reference/..., appendix links into other Rust docs
  const rel = href.replace(/^(\.\.\/)+/, '');
  return { ext: 'https://doc.rust-lang.org/' + (href.startsWith('../') ? rel : 'book/' + rel) };
}
function bookHtml(p) {
  if (BK_CACHE[p.slug]) return BK_CACHE[p.slug];
  const doc = new DOMParser().parseFromString(`<div id="r">${p.html}</div>`, 'text/html');
  const root = doc.getElementById('r');
  // the page title becomes the room heading
  const first = root.querySelector('h1,h2');
  if (first && root.firstElementChild === first) { const pin = doc.createElement('span'); pin.id = first.id; first.replaceWith(pin); }
  // headings: drop mdBook's self-links, namespace ids
  root.querySelectorAll('[id]').forEach(el => { el.id = 'b-' + el.id; });
  root.querySelectorAll('a.header').forEach(a => a.replaceWith(...a.childNodes));
  // links
  root.querySelectorAll('a[href]').forEach(a => {
    const t = bkHref(a.getAttribute('href'));
    if (!t) return;
    if (t.scroll) { a.setAttribute('href', '#' + t.scroll); a.dataset.scroll = t.scroll; }
    else if (t.route) a.setAttribute('href', t.route);
    else { a.setAttribute('href', t.ext); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); a.classList.add('ext'); }
  });
  // code listings
  root.querySelectorAll('pre').forEach(pre => {
    const fig = pre.closest('figure.listing');
    const fn = fig && fig.querySelector('.file-name');
    const name = fn ? fn.textContent.replace(/^Filename:\s*/, '') : '';
    if (fn) fn.remove();
    const wrap = doc.createElement('div'); wrap.innerHTML = bkCode(pre, name);
    pre.replaceWith(wrap.firstElementChild);
  });
  root.querySelectorAll('figure.listing figcaption').forEach(c => c.classList.add('bk-cap'));
  // Ferris explainer in the introduction → Pinch / Pip
  root.querySelectorAll('img.ferris-explain').forEach(img => {
    const kind = (img.getAttribute('src') || '').match(/ferris\/(\w+)\.svg/);
    const k = kind && BK_STICKER[kind[1]] ? kind[1] : null;
    const span = doc.createElement('span'); span.className = 'bk-explain';
    span.innerHTML = k ? bkSticker(k) : '';
    img.replaceWith(span);
  });
  // diagrams
  root.querySelectorAll('img').forEach(img => {
    if (img.closest('.bk-fig')) return;
    const fig = doc.createElement('figure'); fig.className = 'bk-fig';
    img.removeAttribute('class'); img.setAttribute('loading', 'lazy');
    const holder = img.parentElement && img.parentElement.tagName === 'P' && img.parentElement.childElementCount === 1 && !img.parentElement.textContent.trim() ? img.parentElement : img;
    holder.replaceWith(fig); fig.appendChild(img);
    const next = fig.nextElementSibling;
    if (next && next.tagName === 'P' && /^Figure \d/.test(next.textContent.trim())) { const c = doc.createElement('figcaption'); c.innerHTML = next.innerHTML; fig.appendChild(c); next.remove(); }
  });
  root.querySelectorAll('p.caption, span.caption').forEach(c => c.classList.add('bk-cap'));
  // asides → Head First margin notes; quotes → sticky notes; tables → themed tables
  root.querySelectorAll('section.note').forEach(s => {
    s.className = 'hf brain bk-note'; s.removeAttribute('aria-role'); s.setAttribute('role', 'note');
    const h = s.querySelector('h1,h2,h3,h4');
    const tag = doc.createElement('span'); tag.className = 'tag'; tag.textContent = h ? h.textContent : 'Margin note';
    if (h) { if (h.id) tag.id = h.id; h.remove(); }
    s.prepend(tag);
  });
  root.querySelectorAll('blockquote').forEach(b => b.classList.add('bk-quote'));
  root.querySelectorAll('table').forEach(t => {
    const w = t.closest('.table-wrapper');
    const box = doc.createElement('div'); box.className = 'tbl-wrap bk-tbl';
    (w || t).replaceWith(box); box.appendChild(t);
  });
  return (BK_CACHE[p.slug] = root.innerHTML);
}

/* ---------- views ---------- */
function bookProgressOf(g) { const d = g.pages.filter(p => state.done['bk-' + p.slug]).length; return { d, tot: g.pages.length, full: d === g.pages.length, any: d > 0 }; }
function bkTick(p) { return `<span class="tick ${state.done['bk-' + p.slug] ? 'full' : ''}"></span>`; }
function bkMins(p) { return Math.max(1, Math.round(p.words / 230)); }

function viewBookHome() {
  const read = bookRead(), tot = BK.length, pct = Math.round(read / tot * 100);
  const next = BK.find(p => !state.done['bk-' + p.slug]) || BK[0];
  const mins = BK.reduce((a, p) => a + bkMins(p), 0);
  let h = roomHead('library', 'Every page of The Rust Programming Language, read in Pip’s office', 'The Rust Book', 1, read ? 'focused' : 'calm');
  h += `<p class="lede">The whole official Book, offline, in our style. Each chapter is read in the room that teaches the same thing, so Ownership happens in Lost &amp; Found and Concurrency in the Busy Kitchen. Tick a page when you finish it: <b>+${BK_XP} XP</b> each.</p>
  <div class="stats">
    <div class="card stat"><b>${read}/${tot}</b><span>Pages read</span></div>
    <div class="card stat"><b>${pct}%</b><span>Of the Book</span></div>
    <div class="card stat"><b>${BK_CHAPTERS.filter(g => g.key !== 'front' && bookProgressOf(g).full).length}/${BK_CHAPTERS.length - 1}</b><span>Chapters done</span></div>
    <div class="card stat"><b>${Math.round(mins / 60)} h</b><span>Reading time</span></div>
  </div>
  <div class="card next"><span class="hand">${read ? 'Pick up where you left off:' : 'Start at the beginning:'} <b>${esc(next.num ? next.num + ' ' : '')}${esc(next.title)}</b></span><a class="btn" href="#book-${next.slug}">${read ? 'Keep reading' : 'Open the Book'} →</a></div>
  <h2 id="contents">Contents</h2><div class="bk-shelf">`;
  for (const g of BK_CHAPTERS) {
    const pr = bookProgressOf(g), room = g.key === 'front' ? 'library' : bookRoomFor(g.pages[0]), R = ROOMS[room];
    h += `<section class="card bk-ch" style="--ch:${R.ac[0]}"><div class="bk-ch-h"><span class="bk-no">${g.num || '✦'}</span><div><b>${esc(g.key === 'front' ? 'Before you begin' : g.title)}</b><small>Room ${esc(R.no)} · ${esc(R.room)}</small></div><span class="pill ${pr.full ? 'sage' : pr.any ? 'mustard' : ''}">${pr.d}/${pr.tot}</span></div>
      <ol>${g.pages.map(p => `<li><a href="#book-${p.slug}"><span class="n">${esc(p.num)}</span><span>${esc(p.title)}</span>${bkTick(p)}</a></li>`).join('')}</ol></section>`;
  }
  h += `</div>
  <h2 id="credits">Credits and licence</h2>
  <div class="hf fireside"><span class="tag">Whose Book is this?</span>
   <p><cite>The Rust Programming Language</cite> is by Steve Klabnik, Carol Nichols and Chris Krycho, with contributions from the Rust Community. It is free to read at <a href="https://doc.rust-lang.org/book/" target="_blank" rel="noopener">doc.rust-lang.org/book</a> and its source lives at <a href="https://github.com/rust-lang/book" target="_blank" rel="noopener">github.com/rust-lang/book</a>.</p>
   <p>The text here comes unchanged from the copy installed with your Rust toolchain; only the look is Pip’s. The Book is dual-licensed under the <a href="https://github.com/rust-lang/book/blob/main/LICENSE-MIT" target="_blank" rel="noopener">MIT licence</a> and the <a href="https://github.com/rust-lang/book/blob/main/LICENSE-APACHE" target="_blank" rel="noopener">Apache License 2.0</a>. Ferris the crab is swapped for Pinch and Pip in this edition. Prefer the interactive version with quizzes? Try the <a href="https://rust-book.cs.brown.edu/" target="_blank" rel="noopener">Brown University edition</a>.</p>
  </div>`;
  return h;
}

function viewBookPage(route) {
  const p = bookPage(route), i = BK_IDX[p.slug], g = bookChapterOf(p);
  const room = bookRoomFor(p), R = ROOMS[room], tier = bookTier(room);
  const prev = BK[i - 1], next = BK[i + 1];
  const done = !!state.done['bk-' + p.slug];
  const intro = p.depth <= 1;
  const eyebrow = p.num ? (p.depth === 1 ? `The Rust Book · Chapter ${esc(p.num)}` : `The Rust Book · ${esc(p.num)} · ${esc(g.title)}`) : 'The Rust Book';
  let h = `<nav class="crumbs" aria-label="Breadcrumbs"><a href="#book">The Rust Book</a>${g.key !== 'front' && p.depth > 1 ? `<span>›</span><a href="#book-${g.slug}">${esc(g.num)}. ${esc(g.title)}</a>` : ''}<span>›</span><span>${esc(p.title)}</span></nav>`;
  if (intro) h += roomHead(room, eyebrow, p.title, tier, done ? 'delighted' : 'focused');
  else h += `<div class="room"><span class="plaque"><i></i>Room ${esc(R.no)}<b>${esc(R.room)}</b></span></div>
    <div class="bk-head"><div><p class="eyebrow">${eyebrow}</p><h1 id="top"><span class="t">${esc(p.title)}</span></h1></div><div class="bk-head-art">${pip(done ? 'delighted' : 'focused')}</div></div>`;
  h += `<div class="meta"><span class="pill oat">≈ ${bkMins(p)} min read</span><span class="pill ${done ? 'sage' : 'mustard'}">${done ? 'Read ✓' : '+' + BK_XP + ' XP'}</span>${g.key !== 'front' ? `<span class="pill">Chapter ${bookProgressOf(g).d}/${bookProgressOf(g).tot}</span>` : ''}</div>`;
  h += `<article class="bk prose">${bookHtml(p)}</article>`;
  h += `<label class="quest-check bk-done ${done ? 'done' : ''}"><input type="checkbox" data-item="bk-${p.slug}" ${done ? 'checked' : ''}><span>${done ? 'Page read. Nice work.' : 'I’ve read this page'}</span><span class="xp">+${BK_XP} XP</span></label>`;
  h += `<nav class="pager" aria-label="Book pages">${prev ? `<a href="#book-${prev.slug}"><small>← Previous</small><b>${esc(prev.num ? prev.num + ' ' : '')}${esc(prev.title)}</b></a>` : '<span></span>'}${next ? `<a class="nx" href="#book-${next.slug}"><small>Next →</small><b>${esc(next.num ? next.num + ' ' : '')}${esc(next.title)}</b></a>` : `<a class="nx" href="#book"><small>The end →</small><b>Back to the contents</b></a>`}</nav>`;
  return h;
}
function viewBook(route) { return route === 'book' ? viewBookHome() : viewBookPage(route); }
function bookTocItems(route) {
  if (route === 'book') return [['contents', 'Contents'], ['credits', 'Credits and licence']];
  const p = bookPage(route); if (!p) return [];
  const doc = new DOMParser().parseFromString(bookHtml(p), 'text/html');
  return [...doc.querySelectorAll('h2[id],h3[id]')].slice(0, 30).map(el => [el.id, el.textContent.trim()]);
}
function bookAfter(route) {
  document.body.classList.toggle('in-book', isBookRoute(route));
  const q = document.getElementById('q'); if (q) { q.dataset.ph = q.dataset.ph || q.placeholder; q.placeholder = isBookRoute(route) ? 'Search the whole Rust Book' : q.dataset.ph; }
  bkProgress();
  const a = route.split('~')[1];
  if (a) requestAnimationFrame(() => { const el = document.getElementById(a); if (el) el.scrollIntoView({ block: 'start' }); });
}

/* ---------- sidebar while reading: the Book's own contents, plus full-text search ---------- */
function bookSidebar(q, cur) {
  if (!isBookRoute(cur)) return false;
  const p = bookPage(cur), g = p ? bookChapterOf(p) : null;
  let h = `<div class="grp"><a href="#start"><span class="n">←</span>Back to the Sprint</a><a href="#book" class="${cur === 'book' ? 'on' : ''}"><span class="n">¶</span>Book contents<span class="pill">${bookRead()}/${BK.length}</span></a></div>`;
  if (q) {
    const hits = [];
    for (const x of BK) {
      const inTitle = x.title.toLowerCase().includes(q);
      const at = x.text.toLowerCase().indexOf(q);
      if (inTitle || at >= 0) hits.push({ x, inTitle, at });
    }
    hits.sort((a, b) => b.inTitle - a.inTitle);
    h += `<div class="grp"><div class="gh">In the Book<span class="pill">${hits.length}</span></div>`;
    hits.slice(0, 40).forEach(({ x, at }) => {
      const snip = at >= 0 ? x.text.slice(Math.max(0, at - 40), at + q.length + 60) : '';
      const mark = snip ? esc(snip).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[&<>"']/g, ''), 'ig'), s => `<mark>${s}</mark>`) : '';
      h += `<a href="#book-${x.slug}" class="bk-hit ${cur === 'book-' + x.slug ? 'on' : ''}"><span class="n">${esc(x.num)}</span><span><b>${esc(x.title)}</b>${mark ? `<small>…${mark}…</small>` : ''}</span></a>`;
    });
    if (!hits.length) h += `<p style="padding:8px;color:var(--soft)">Nothing in the Book matches “${esc(q)}”.</p>`;
    h += '</div>';
  } else {
    for (const c of BK_CHAPTERS) {
      const pr = bookProgressOf(c), open = c === g;
      h += `<div class="grp bk-grp${open ? ' open' : ''}">`;
      if (c.key === 'front') h += `<div class="gh">Front matter</div>` + c.pages.map(x => `<a href="#book-${x.slug}" class="${cur === 'book-' + x.slug ? 'on' : ''}"><span class="n">✦</span><span>${esc(x.title)}</span>${bkTick(x)}</a>`).join('');
      else {
        h += `<a href="#book-${c.slug}" class="bk-chap ${cur === 'book-' + c.slug ? 'on' : ''}"><span class="n">${String(c.num).padStart(2, '0')}</span><span>${esc(c.title)}</span><span class="tick ${pr.full ? 'full' : pr.any ? 'half' : ''}"></span></a>`;
        if (open) h += c.pages.slice(1).map(x => `<a href="#book-${x.slug}" class="sub ${cur === 'book-' + x.slug ? 'on' : ''}"><span class="n">${esc(x.num.split('.').slice(1).join('.'))}</span><span>${esc(x.title)}</span>${bkTick(x)}</a>`).join('');
      }
      h += '</div>';
    }
  }
  document.getElementById('side').innerHTML = h;
  const on = document.querySelector('#side a.on'); if (on && !q) on.scrollIntoView({ block: 'nearest' });
  return true;
}

/* ---------- reading progress bar + code toggles ---------- */
function bkProgress() {
  let bar = document.getElementById('bkBar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'bkBar'; bar.className = 'bk-bar'; bar.innerHTML = '<i></i>'; document.body.appendChild(bar); }
  const on = document.body.classList.contains('in-book') && location.hash.length > 6;
  bar.hidden = !on;
  if (!on) return;
  const art = document.querySelector('.bk'); if (!art) return;
  const r = art.getBoundingClientRect(), total = r.height - innerHeight * .6;
  const pct = Math.min(100, Math.max(0, (-r.top + innerHeight * .25) / Math.max(1, total) * 100));
  bar.firstChild.style.width = pct + '%';
}
addEventListener('scroll', () => requestAnimationFrame(bkProgress), { passive: true });
addEventListener('resize', bkProgress);
document.addEventListener('click', e => {
  const b = e.target.closest('.bk-eye'); if (!b) return;
  const box = b.closest('.code'), on = !box.classList.contains('show-all');
  box.classList.toggle('show-all', on); b.setAttribute('aria-pressed', String(on));
  b.textContent = on ? '⋯ hide extra lines' : '⋯ hidden lines';
});

/* ---------- curriculum chapters get shortcuts to the matching Book pages ---------- */
function bookShelfFor(c) {
  const seen = new Set(), out = [];
  for (const x of c.res || []) {
    const m = /^https:\/\/(?:doc\.rust-lang\.org\/(?:stable\/)?book|rust-book\.cs\.brown\.edu)\/([a-z0-9-]+)\.html/i.exec(x.u || '');
    if (!m || BK_IDX[m[1]] == null || seen.has(m[1])) continue;
    seen.add(m[1]); const p = BK[BK_IDX[m[1]]], g = bookChapterOf(p);
    const pages = p.depth === 1 ? g.pages : [p];
    out.push(...pages.filter(q => !out.includes(q)));
  }
  if (!out.length) return '';
  return `<div class="card bk-shelfbar"><div class="bk-sb-h">${crab('happy')}<div><b>Read it right here</b><small>These Book pages open inside the app, themed like this room. +${BK_XP} XP each.</small></div></div>
  <div class="bk-sb-list">${out.map(p => `<a href="#book-${p.slug}" class="${state.done['bk-' + p.slug] ? 'read' : ''}"><span class="n">${esc(p.num)}</span>${esc(p.title)}${state.done['bk-' + p.slug] ? ' ✓' : ''}</a>`).join('')}</div></div>`;
}
