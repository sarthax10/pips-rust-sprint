/* =========================================================
   PIP'S READER: extras for reading the Rust Book in the app.
   - Reading settings: text size, width, spacing, font, paper, patterns, focus mode
   - Resume where you stopped, on every page
   - Highlights in four colours, with margin notes, sent to Pip's Notes if you like
   - Run any listing right on the page (Rust Playground, or your own rustc offline),
     edit it first, and get compiler errors explained
   - "Check yourself" quiz at the end of each chapter (+XP)
   - Read aloud, and keyboard shortcuts
   Loaded after the guide; hooks in by wrapping bookAfter().
   ========================================================= */
(function () {
  const api = window.pipWindow || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const route = () => (location.hash.slice(1) || 'start').split('~')[0];
  const onPage = () => { const r = route(); return r !== 'book' && isBookRoute(r); };
  const slugNow = () => bookSlug(route());

  /* ---------------- reading settings ---------------- */
  const DEF = { size: 1, width: 1, lh: 1, font: 'round', paper: 'room', pat: 'book', rate: 1, focus: false };
  let S = { ...DEF, ...ls('pip-reader', {}) };
  const SIZES = ['.94rem', '1.04rem', '1.15rem', '1.28rem', '1.42rem'], WIDTHS = ['62ch', '74ch', '88ch'], LHS = ['1.6', '1.75', '1.95'];
  const FONTS = { round: ['Rounded', 'var(--f-body)'], serif: ['Serif', 'Georgia,Cambria,"Times New Roman",serif'], sans: ['Clean', '"Segoe UI",system-ui,sans-serif'], mono: ['Mono', 'var(--f-mono)'] };
  const PAPERS = { room: 'Room', light: 'Light', sepia: 'Sepia', night: 'Night' };
  function applySettings() {
    const b = document.body.style;
    b.setProperty('--bk-fs', SIZES[S.size]); b.setProperty('--bk-w', WIDTHS[S.width]); b.setProperty('--bk-lh', LHS[S.lh]);
    b.setProperty('--bk-font', FONTS[S.font][1]);
    document.body.dataset.paper = S.paper;
    document.body.classList.toggle('pat-off-all', S.pat === 'off');
    document.body.classList.toggle('pat-on-all', S.pat === 'on');
    document.body.classList.toggle('bk-focus', !!S.focus);
    put('pip-reader', S);
    paperAccent();
  }
  // The room's accent colour is picked for the room's own paper. On another paper, use the room's
  // light-paper or dark-paper accent instead, so headings and links stay readable.
  function paperAccent() {
    const b = document.body.style, on = isBookRoute(route()) && S.paper !== 'room';
    let R = null; try { R = ROOMS[curRoom]; } catch {}
    if (!on || !R) { ['--rust', '--rust-dk', '--link', '--on-rust'].forEach(k => b.removeProperty(k)); return; }
    if (S.paper === 'night') { b.setProperty('--rust', R.ac[1]); b.setProperty('--rust-dk', `color-mix(in srgb,${R.ac[1]} 82%,white)`); b.setProperty('--link', `color-mix(in srgb,${R.ac[1]} 82%,white)`); b.setProperty('--on-rust', '#1A120E'); }
    else { b.setProperty('--rust', R.ac[0]); b.setProperty('--rust-dk', `color-mix(in srgb,${R.ac[0]} 80%,black)`); b.setProperty('--link', `color-mix(in srgb,${R.ac[0]} 85%,black)`); b.setProperty('--on-rust', '#FBF3E2'); }
  }
  applySettings();
  function seg(name, key, opts) {
    return `<div class="rd-row"><span>${name}</span><div class="rd-seg">${opts.map(([v, l, t]) => `<button data-set="${key}" data-v="${v}" aria-pressed="${S[key] == v}"${t ? ` title="${t}"` : ''}>${l}</button>`).join('')}</div></div>`;
  }
  function settingsHtml() {
    return `<div class="rd-pop" id="rdSettings" role="dialog" aria-label="Reading settings">
      <div class="rd-row"><span>Text size</span><div class="rd-seg"><button data-step="size" data-d="-1" title="Smaller">A−</button><b class="rd-val">${S.size + 1}/5</b><button data-step="size" data-d="1" title="Bigger">A+</button></div></div>
      ${seg('Width', 'width', [[0, 'Narrow'], [1, 'Normal'], [2, 'Wide']])}
      ${seg('Spacing', 'lh', [[0, 'Snug'], [1, 'Normal'], [2, 'Airy']])}
      ${seg('Font', 'font', Object.entries(FONTS).map(([k, [l]]) => [k, `<span style="font-family:${FONTS[k][1].replace(/"/g, '&quot;')}">${l}</span>`]))}
      ${seg('Paper', 'paper', Object.entries(PAPERS).map(([k, l]) => [k, `<i class="rd-sw rd-${k}"></i>${l}`]))}
      ${seg('Patterns', 'pat', [['book', 'Off in Book', 'Plain paper in the Book, patterns in the guide'], ['off', 'Off', 'No patterns anywhere'], ['on', 'On', 'Patterns everywhere']])}
      ${seg('Read-aloud speed', 'rate', [[0.8, '0.8×'], [1, '1×'], [1.2, '1.2×'], [1.4, '1.4×']])}
      <button class="rd-defaults" data-reset>Back to defaults</button>
    </div>`;
  }

  /* ---------------- the toolbar under the page title ---------------- */
  function toolbar(p) {
    const n = (H[p.slug] || []).length;
    return `<div class="rd-bar" id="rdBar">
      <button class="rd-btn" data-act="settings" title="Reading settings (T)"><b>Aa</b><span>Display</span></button>
      <button class="rd-btn" data-act="listen" title="Read this page aloud (L)" aria-pressed="false">${ICON.speak}<span>Listen</span></button>
      <button class="rd-btn" data-act="focus" title="Hide the side panels (F)" aria-pressed="${!!S.focus}">${ICON.focus}<span>Focus</span></button>
      <button class="rd-btn" data-act="hls" title="Your highlights on this page">${ICON.pen}<span>Highlights</span>${n ? `<em>${n}</em>` : ''}</button>
      <button class="rd-btn" data-act="keys" title="Keyboard shortcuts (?)">${ICON.keys}<span>Keys</span></button>
      <span class="rd-gap"></span><span id="rdResume"></span>
    </div>`;
  }
  const ICON = {
    speak: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="var(--mustard)"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    focus: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="var(--sticky)"/><path d="M3 21h18"/></svg>',
    keys: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2.5" fill="var(--card)"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/></svg>',
    run: '▶', edit: '✎'
  };
  function closePops(except) { $$('.rd-pop').forEach(p => { if (p !== except) p.remove(); }); }
  function popUnder(btn, html) {
    closePops(); const box = document.createElement('div'); box.innerHTML = html; const pop = box.firstElementChild;
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = Math.max(10, Math.min(r.left, innerWidth - w - 14)) + 'px'; pop.style.top = (r.bottom + 8) + 'px';
    return pop;
  }

  /* ---------------- resume reading ---------------- */
  let POS = ls('pip-bk-pos', {});
  let posT = 0;
  function articleFrac() { const a = $('.bk'); if (!a) return 0; const r = a.getBoundingClientRect(); return Math.min(1, Math.max(0, (-r.top + innerHeight * .3) / Math.max(1, r.height))); }
  addEventListener('scroll', () => {
    if (!onPage()) return; clearTimeout(posT);
    posT = setTimeout(() => { const f = articleFrac(); POS[slugNow()] = Math.round(f * 1000) / 1000; POS._last = slugNow(); put('pip-bk-pos', POS); }, 400);
  }, { passive: true });
  function scrollToFrac(f) { const a = $('.bk'); if (!a) return; const top = a.getBoundingClientRect().top + scrollY + f * a.getBoundingClientRect().height - innerHeight * .3; scrollTo({ top: Math.max(0, top) }); }
  function resumeChip(p, hasAnchor) {
    const f = POS[p.slug], el = $('#rdResume'); if (!el) return;
    if (!hasAnchor && f > .04 && f < .97) el.innerHTML = `<button class="rd-resume" data-act="resume" data-f="${f}">↧ Continue where you stopped <b>${Math.round(f * 100)}%</b></button>`;
  }
  function bookHomeResume() {
    const s = POS._last, i = s != null ? BK_IDX[s] : null; if (i == null) return;
    const p = BK[i], f = POS[s] || 0, next = $('.main .card.next'); if (!next || $('.rd-continue')) return;
    const div = document.createElement('div');
    div.className = 'card rd-continue';
    div.innerHTML = `<span class="hand">You were reading <b>${esc(p.num ? p.num + ' ' : '')}${esc(p.title)}</b>${f > .04 ? ` · ${Math.round(f * 100)}% through` : ''}</span><a class="btn" href="#book-${p.slug}" data-resume="${p.slug}">Jump back in →</a>`;
    next.before(div);
  }

  /* ---------------- highlights ---------------- */
  let H = ls('pip-bk-hl', {});
  const COLORS = ['sun', 'mint', 'sky', 'rose'];
  const saveH = () => put('pip-bk-hl', H);
  function textNodes(root) {
    const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.bar-top,.bk-sticker,svg,button,.bk-out,.rd-quiz,.bk-explain') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  function offsetOf(root, node, off) {
    const P = document.createRange(); P.setStart(node, off); P.collapse(true);
    let base = 0;
    for (const t of textNodes(root)) {
      if (P.comparePoint(t, t.length) <= 0) { base += t.length; continue; }
      if (P.comparePoint(t, 0) < 0) return base + (t === node ? off : 0);
      return base;
    }
    return base;
  }
  function wrapRange(root, s, e, h) {
    const segs = []; let base = 0;
    for (const t of textNodes(root)) {
      const a = base, b = base + t.length; base = b;
      if (b <= s || a >= e) continue;
      segs.push({ t, s: Math.max(0, s - a), e: Math.min(t.length, e - a) });
    }
    segs.forEach(({ t, s, e }, i) => {
      if (!t.data.slice(s, e).trim() && segs.length > 1) return;
      let n = t; if (e < n.length) n.splitText(e); if (s > 0) n = n.splitText(s);
      const m = document.createElement('mark'); m.className = 'bk-hl hl-' + h.color + (h.note ? ' has-note' : ''); m.dataset.hl = h.id;
      if (h.note) m.title = h.note;
      if (i === segs.length - 1) m.dataset.last = '1';
      n.replaceWith(m); m.appendChild(n);
    });
    return segs.length > 0;
  }
  function locate(flat, h) {
    let best = -1, at = flat.indexOf(h.text);
    while (at >= 0) { if (flat.slice(Math.max(0, at - h.pre.length), at) === h.pre) return at; if (best < 0) best = at; at = flat.indexOf(h.text, at + 1); }
    return best;
  }
  function applyHighlights(p) {
    const root = $('.bk'); if (!root) return;
    const list = H[p.slug] || [];
    const flat = textNodes(root).map(t => t.data).join('');
    for (const h of list) { const at = locate(flat, h); h.lost = at < 0; if (at >= 0) wrapRange(root, at, at + h.text.length, h); }
  }
  function unwrap(id) { $$(`mark.bk-hl[data-hl="${id}"]`).forEach(m => { m.replaceWith(...m.childNodes); }); $('.bk')?.normalize(); }
  function addHighlight(color) {
    const sel = getSelection(), root = $('.bk'); if (!sel.rangeCount || !root) return;
    const r = sel.getRangeAt(0);
    const s = offsetOf(root, r.startContainer, r.startOffset), e = offsetOf(root, r.endContainer, r.endOffset);
    const flat = textNodes(root).map(t => t.data).join('');
    const text = flat.slice(s, e); if (!text.trim()) return;
    const h = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, pre: flat.slice(Math.max(0, s - 40), s), color, note: '', t: Date.now() };
    (H[slugNow()] = H[slugNow()] || []).push(h); saveH();
    sel.removeAllRanges(); hideSelBar();
    wrapRange(root, s, e, h); refreshCount();
    return h;
  }
  function findH(id) { for (const [slug, l] of Object.entries(H)) { const h = l.find(x => x.id === id); if (h) return [slug, h]; } return []; }
  function refreshCount() { const b = $('[data-act="hls"]'); if (!b) return; const n = (H[slugNow()] || []).length; b.querySelector('em')?.remove(); if (n) b.insertAdjacentHTML('beforeend', `<em>${n}</em>`); }
  function hlPopover(mark) {
    const [slug, h] = findH(mark.dataset.hl); if (!h) return;
    const pop = popUnder(mark, `<div class="rd-pop rd-hlpop" role="dialog" aria-label="Highlight">
      <div class="rd-colors">${COLORS.map(c => `<button class="rd-dot hl-${c}" data-recolor="${c}" aria-pressed="${h.color === c}" title="${c}"></button>`).join('')}</div>
      <textarea id="hlNote" rows="3" placeholder="Add a margin note… (why does this matter?)">${esc(h.note || '')}</textarea>
      <div class="rd-acts"><button data-hlclip>→ Pip’s Notes</button><button data-hldel class="danger">Remove</button></div></div>`);
    pop.dataset.id = h.id;
    const ta = $('#hlNote', pop);
    ta.addEventListener('input', () => { h.note = ta.value.trim(); saveH(); $$(`mark.bk-hl[data-hl="${h.id}"]`).forEach(m => { m.classList.toggle('has-note', !!h.note); m.title = h.note; }); });
  }
  function hlListPopover(btn) {
    const list = H[slugNow()] || [];
    popUnder(btn, `<div class="rd-pop rd-hllist" role="dialog" aria-label="Highlights on this page">
      <b class="rd-h">On this page</b>
      ${list.length ? list.map(h => `<button class="rd-hlitem" data-goto="${h.id}"><i class="rd-dot hl-${h.color}"></i><span>${esc(h.text.slice(0, 120))}${h.text.length > 120 ? '…' : ''}${h.note ? `<small>✎ ${esc(h.note)}</small>` : ''}${h.lost ? '<small>(couldn’t find this text any more)</small>' : ''}</span></button>`).join('') : '<p>Select any text on the page to highlight it.</p>'}
      <div class="rd-acts">${list.length ? '<button data-hlcopy>Copy as Markdown</button>' : ''}<a href="#book" data-goyourhl>All highlights</a></div></div>`);
  }
  function mdFor(slug, list) {
    const p = BK[BK_IDX[slug]];
    return `## ${p.num ? p.num + ' ' : ''}${p.title}\n\n` + list.map(h => `> ${h.text.replace(/\s*\n\s*/g, ' ')}\n${h.note ? `\n${h.note}\n` : ''}`).join('\n') + `\n[Open in the Book](pip:book-${slug})\n`;
  }
  function allHighlightsHtml() {
    const entries = Object.entries(H).filter(([s, l]) => l.length && BK_IDX[s] != null).sort((a, b) => BK_IDX[a[0]] - BK_IDX[b[0]]);
    const n = entries.reduce((a, [, l]) => a + l.length, 0);
    let h = `<h2 id="yourhl">Your highlights</h2>`;
    if (!n) return h + `<p class="rd-empty">Nothing yet. Select text on any Book page and pick a colour to highlight it. Add a margin note to explain it in your own words.</p>`;
    h += `<p class="rd-empty">${n} highlight${n > 1 ? 's' : ''} on ${entries.length} page${entries.length > 1 ? 's' : ''}. <button class="btn small ghost" data-hlcopyall>Copy all as Markdown</button></p><div class="rd-allhl">`;
    for (const [slug, list] of entries) {
      const p = BK[BK_IDX[slug]];
      h += `<section class="card"><a class="rd-allh" href="#book-${slug}"><span class="n">${esc(p.num)}</span>${esc(p.title)}</a>${list.map(x => `<a class="rd-quote hl-${x.color}" href="#book-${slug}" data-goto-after="${x.id}">“${esc(x.text.length > 260 ? x.text.slice(0, 260) + '…' : x.text)}”${x.note ? `<small>✎ ${esc(x.note)}</small>` : ''}</a>`).join('')}</section>`;
    }
    return h + '</div>';
  }

  // the selection toolbar: four colours, a note, and clip-to-notes
  const selBar = document.createElement('div'); selBar.className = 'rd-selbar'; selBar.hidden = true;
  selBar.innerHTML = COLORS.map(c => `<button class="rd-dot hl-${c}" data-hlnew="${c}" title="Highlight (${c})"></button>`).join('') + `<button class="rd-sb-txt" data-hlnote title="Highlight and add a note">✎ Note</button><button class="rd-sb-txt" data-hlsel title="Clip to Pip’s Notes">→ Notes</button>`;
  document.body.appendChild(selBar);
  function hideSelBar() { selBar.hidden = true; }
  document.addEventListener('mouseup', e => {
    if (e.target.closest && e.target.closest('.rd-selbar,.rd-pop')) return;
    setTimeout(() => {
      const sel = getSelection(), root = $('.bk');
      if (!onPage() || !root || !sel.rangeCount || sel.isCollapsed || sel.toString().trim().length < 2) return hideSelBar();
      const r = sel.getRangeAt(0); if (!root.contains(r.commonAncestorContainer)) return hideSelBar();
      const clip = $('#clipBtn'); if (clip) clip.hidden = true;   // this bar has its own "→ Notes"
      const b = r.getBoundingClientRect();
      selBar.hidden = false;
      selBar.style.left = Math.min(Math.max(b.left + b.width / 2, 120), innerWidth - 120) + 'px';
      selBar.style.top = Math.max(b.top - 10, 96) + 'px';
    }, 30);
  });
  addEventListener('scroll', hideSelBar, { passive: true });
  selBar.addEventListener('mousedown', e => e.preventDefault());

  /* ---------------- running code ---------------- */
  const ORIG = new WeakMap();
  function enhanceCode() {
    $$('.bk .bk-code').forEach(box => {
      const play = $('a.play', box); if (!play || box.dataset.rd) return;
      box.dataset.rd = '1';
      const ed = (/edition=(\d{4})/.exec(play.getAttribute('href')) || [])[1] || '2024';
      box.dataset.edition = ed;
      const run = document.createElement('button'); run.className = 'play rd-run'; run.textContent = 'Run ▸'; run.title = 'Run it here (Ctrl+Enter while editing)';
      const edit = document.createElement('button'); edit.className = 'bk-eye rd-edit'; edit.textContent = '✎ Edit'; edit.title = 'Change the code and run your version';
      play.textContent = '↗'; play.title = 'Open in the Rust Playground'; play.classList.add('rd-ext');
      play.before(edit, run);
    });
  }
  function codeOf(box) { return $('pre code', box).textContent.replace(/ /g, ' '); }
  async function runBox(box) {
    const code = codeOf(box), btn = $('.rd-run', box);
    let out = $('.bk-out', box);
    if (!out) { out = document.createElement('div'); out.className = 'bk-out'; box.appendChild(out); }
    out.innerHTML = `<div class="bk-out-h"><span class="rd-spin"></span>Compiling and running…</div>`;
    btn.disabled = true;
    const tests = /#\[test\]/.test(code) && !/fn\s+main\s*\(/.test(code);
    const req = { code, edition: box.dataset.edition, crateType: /fn\s+main\s*\(/.test(code) ? 'bin' : 'lib', tests };
    let r;
    try { r = api.runRust ? await api.runRust(req) : null; } catch (e) { r = { ok: false, stdout: '', stderr: String(e.message || e), where: 'none' }; }
    btn.disabled = false;
    if (!r) { out.innerHTML = '<div class="bk-out-h">Running code needs the desktop app.</div>'; return; }
    const errs = [...new Set((r.stderr.match(/error\[(E\d{4})\]/g) || []).map(x => x.slice(6, 11)))];
    const stderr = r.stderr.replace(/^\s*(Compiling|Finished|Running)\b.*\n?/gm, '').trimEnd();
    const where = r.where === 'playground' ? 'Rust Playground' : r.where === 'local' ? 'your rustc' : '';
    const kind = r.ok ? 'ok' : (errs.length || /error(\[|:)/.test(stderr) ? 'err' : 'warn');
    const mood = r.ok ? '✓ Ran fine' : kind === 'err' ? '✗ Didn’t compile' : '! Stopped';
    out.innerHTML = `<div class="bk-out-h ${kind}"><b>${mood}</b>${where ? `<span>· ${where}</span>` : ''}${r.exit && !r.ok ? `<span>· ${esc(r.exit)}</span>` : ''}<span class="sp"></span><button class="rd-x" data-closeout title="Close">×</button></div>
      ${r.note ? `<p class="bk-out-note">${esc(r.note)}</p>` : ''}
      ${r.stdout ? `<pre class="so">${esc(r.stdout)}</pre>` : ''}
      ${stderr ? `<pre class="se">${colour(stderr)}</pre>` : ''}
      ${!r.stdout && !stderr ? '<pre class="so dim">(no output)</pre>' : ''}
      ${errs.length ? `<div class="bk-out-x">${errs.map(c => `<button data-explain="${c}">What does ${c} mean?</button>`).join('')}</div>` : ''}`;
  }
  function colour(s) {
    return esc(s).replace(/^(error(\[E\d{4}\])?:?.*)$/gm, '<b class="e">$1</b>').replace(/^(warning:?.*)$/gm, '<b class="w">$1</b>').replace(/^(\s*(help|note):.*)$/gm, '<i class="h">$1</i>');
  }
  function toggleEdit(box) {
    const code = $('pre code', box), btn = $('.rd-edit', box);
    if (code.isContentEditable) {
      code.contentEditable = 'false'; btn.textContent = '✎ Edit'; box.classList.remove('editing');
      return;
    }
    if (!ORIG.has(box)) ORIG.set(box, code.innerHTML);
    box.classList.add('show-all', 'editing'); const eye = $('.bk-eye:not(.rd-edit)', box); if (eye) { eye.setAttribute('aria-pressed', 'true'); eye.textContent = '⋯ hide extra lines'; }
    code.contentEditable = 'plaintext-only'; code.spellcheck = false; code.focus();
    btn.textContent = '✓ Done';
    if (!$('.rd-reset', box)) { const rs = document.createElement('button'); rs.className = 'bk-eye rd-reset'; rs.textContent = '↺ Reset'; rs.title = 'Put the Book’s code back'; btn.after(rs); }
  }
  async function explain(codeId) {
    let txt = null; try { txt = api.explainError ? await api.explainError(codeId) : null; } catch {}
    const url = `https://doc.rust-lang.org/error_codes/${codeId}.html`;
    const body = txt ? mdLite(txt) : `<p>Couldn’t ask your Rust install about it (is <code>rustc</code> on your PATH?).</p>`;
    modal(`<div class="rd-modal-h">${typeof crab === 'function' ? crab('happy') : ''}<div><small>The compiler explains</small><b>${codeId}</b></div><button class="rd-x" data-closemodal>×</button></div>
      <div class="rd-modal-b prose">${body}<p><a href="${url}" target="_blank" rel="noopener">Read ${codeId} in the error index ↗</a></p></div>`);
  }
  function mdLite(t) {
    const parts = t.split(/```[a-z_,]*\n?/);
    return parts.map((p, i) => i % 2 ? `<div class="code"><pre><code>${typeof hl === 'function' ? hl(p.replace(/\n$/, '')) : esc(p)}</code></pre></div>`
      : p.trim().split(/\n{2,}/).map(par => par.trim() ? `<p>${esc(par).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, ' ')}</p>` : '').join('')).join('');
  }
  function modal(html) {
    closeModal();
    const m = document.createElement('div'); m.className = 'rd-modal'; m.innerHTML = `<div class="rd-modal-card" role="dialog">${html}</div>`;
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-closemodal]')) closeModal(); });
    document.body.appendChild(m);
  }
  function closeModal() { $('.rd-modal')?.remove(); }

  /* ---------------- chapter quizzes ---------------- */
  const QZ = {};   // answers so far, per chapter: { qi: chosenIndex }
  function seeded(n, seed) { const a = [...Array(n).keys()]; let x = seed * 9301 + 49297; for (let i = n - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  function quizHtml(num) {
    const Q = BK_QUIZ[num]; if (!Q) return '';
    const id = 'bkq-' + num, done = !!state.done[id], ans = QZ[num] || {};
    let h = `<section class="rd-quiz card${done ? ' passed' : ''}" id="quiz" data-ch="${num}"><div class="rd-quiz-h">${typeof crab === 'function' ? crab(done ? 'happy' : 'happy') : ''}<div><small>Check yourself · Chapter ${num}</small><b>${done ? 'Chapter quiz passed ✓' : 'Three quick questions before you move on'}</b></div><span class="pill ${done ? 'sage' : 'mustard'}">${done ? 'Done' : '+' + BK_QUIZ_XP + ' XP'}</span></div>`;
    Q.forEach(([q, opts, why], qi) => {
      const order = seeded(opts.length, num * 7 + qi), pick = ans[qi], right = pick === 0 || done;
      h += `<fieldset class="rd-q"><legend><span class="n">${qi + 1}</span>${inline(q)}</legend><div class="rd-opts">`;
      order.forEach(oi => {
        const st = done ? (oi === 0 ? 'right' : '') : pick === oi ? (oi === 0 ? 'right' : 'wrong') : '';
        h += `<button class="rd-opt ${st}" data-q="${qi}" data-o="${oi}" ${right ? 'disabled' : ''}>${inline(opts[oi])}</button>`;
      });
      h += `</div>${pick != null || done ? `<p class="rd-why ${right ? 'ok' : 'no'}"><b>${right ? 'Yes!' : 'Not quite.'}</b> ${right ? inline(why) : 'Have another go: it’s in this chapter.'}</p>` : ''}</fieldset>`;
    });
    return h + '</section>';
  }
  function answer(btn) {
    const box = btn.closest('.rd-quiz'), num = +box.dataset.ch, qi = +btn.dataset.q, oi = +btn.dataset.o;
    (QZ[num] = QZ[num] || {})[qi] = oi;
    const allRight = BK_QUIZ[num].every((_, i) => QZ[num][i] === 0);
    if (allRight && !state.done['bkq-' + num]) {
      const y = scrollY; state.done['bkq-' + num] = today(); state.days[today()] = (state.days[today()] || 0) + 1; save(); render(); scrollTo(0, y);
      toast('+' + BK_QUIZ_XP + ' XP', `Chapter ${num} quiz passed. Pinch is impressed.`, 'delighted');
    } else { box.outerHTML = quizHtml(num); }
  }

  /* ---------------- read aloud ---------------- */
  const TTS = window.speechSynthesis; let speaking = false, sIdx = 0, sBlocks = [];
  function blocks() { return $$('.bk p, .bk li, .bk h2, .bk h3, .bk .bk-quote').filter(el => !el.closest('.code,.bk-fig,.rd-quiz') && !el.querySelector('p') && el.textContent.trim()); }
  function speakFrom(i) {
    if (!TTS) return; sIdx = i;
    $$('.bk-speaking').forEach(x => x.classList.remove('bk-speaking'));
    const el = sBlocks[i]; if (!el) return stopSpeak();
    el.classList.add('bk-speaking'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const u = new SpeechSynthesisUtterance(el.textContent.replace(/\s+/g, ' ').trim());
    u.rate = S.rate; u.lang = 'en-US';
    u.onend = () => { if (speaking) speakFrom(i + 1); };
    TTS.speak(u);
  }
  function startSpeak() {
    if (!TTS) return toast('No voice available', 'Windows has no text-to-speech voice installed.', 'worried');
    sBlocks = blocks(); const first = sBlocks.findIndex(el => el.getBoundingClientRect().bottom > 120);
    speaking = true; TTS.cancel(); speakFrom(Math.max(0, first)); listenBtn(true);
  }
  function stopSpeak() { speaking = false; TTS && TTS.cancel(); $$('.bk-speaking').forEach(x => x.classList.remove('bk-speaking')); listenBtn(false); }
  function listenBtn(on) { const b = $('[data-act="listen"]'); if (b) { b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = on ? 'Stop' : 'Listen'; } }

  /* ---------------- keyboard ---------------- */
  const K = x => `<kbd>${x}</kbd>`;
  const KEYS = [[K('←') + ' ' + K('→'), 'Previous / next page'], [K('/'), 'Search the Book'], [K('T'), 'Reading settings'], [K('F'), 'Focus mode (hide the side panels)'], [K('L'), 'Read aloud / stop'], [K('1') + '–' + K('4'), 'Highlight the selected text'], [K('Ctrl') + '+' + K('Enter'), 'Run the code you are editing'], [K('Esc'), 'Close pop-ups, stop reading aloud'], [K('?'), 'This list']];
  function keysModal() { modal(`<div class="rd-modal-h">${typeof pip === 'function' ? pip('focused') : ''}<div><small>While reading the Book</small><b>Keyboard shortcuts</b></div><button class="rd-x" data-closemodal>×</button></div><div class="rd-modal-b"><table class="rd-keys">${KEYS.map(([k, d]) => `<tr><td>${k}</td><td>${d}</td></tr>`).join('')}</table></div>`); }
  document.addEventListener('keydown', e => {
    const t = e.target, typing = t.closest && (t.closest('input,textarea,select,[contenteditable="true"],[contenteditable="plaintext-only"],.cm-editor,#notesDock'));
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && t.closest && t.closest('.bk-code.editing')) { e.preventDefault(); runBox(t.closest('.bk-code')); return; }
    if (e.key === 'Escape') { if ($('.rd-modal')) closeModal(); else if ($('.rd-pop')) closePops(); else if (speaking) stopSpeak(); hideSelBar(); return; }
    if (typing || e.ctrlKey || e.altKey || e.metaKey || !isBookRoute(route())) return;
    const sel = getSelection(), hasSel = sel && !sel.isCollapsed && !selBar.hidden;
    if (hasSel && /^[1-4]$/.test(e.key)) { e.preventDefault(); addHighlight(COLORS[+e.key - 1]); return; }
    if (e.key === '/') { e.preventDefault(); $('#q')?.focus(); return; }
    if (e.key === '?') { e.preventDefault(); keysModal(); return; }
    if (!onPage()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const a = e.key === 'ArrowLeft' ? $('.pager a:not(.nx)') : $('.pager a.nx'); if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); } return; }
    const k = e.key.toLowerCase();
    if (k === 'f') { S.focus = !S.focus; applySettings(); const b = $('[data-act="focus"]'); b && b.setAttribute('aria-pressed', String(S.focus)); }
    else if (k === 'l') speaking ? stopSpeak() : startSpeak();
    else if (k === 't') { const b = $('[data-act="settings"]'); b && b.click(); }
  });

  /* ---------------- clicks ---------------- */
  document.addEventListener('click', async e => {
    const t = e.target;
    const inPop = t.closest('.rd-pop'), act = t.closest('[data-act]');
    if (!inPop && !act && !t.closest('mark.bk-hl')) closePops();
    if (act) {
      const a = act.dataset.act;
      if (a === 'settings') { if ($('#rdSettings')) return closePops(); popUnder(act, settingsHtml()); }
      else if (a === 'listen') speaking ? stopSpeak() : startSpeak();
      else if (a === 'focus') { S.focus = !S.focus; applySettings(); act.setAttribute('aria-pressed', String(S.focus)); }
      else if (a === 'hls') { if ($('.rd-hllist')) return closePops(); hlListPopover(act); }
      else if (a === 'keys') keysModal();
      else if (a === 'resume') { scrollToFrac(+act.dataset.f); act.remove(); }
      return;
    }
    if (inPop) {
      const st = t.closest('[data-set]'), step = t.closest('[data-step]');
      if (st) { const v = st.dataset.v; S[st.dataset.set] = isNaN(+v) ? v : +v; applySettings(); popUnder($('[data-act="settings"]'), settingsHtml()); return; }
      if (step) { S.size = Math.min(SIZES.length - 1, Math.max(0, S.size + +step.dataset.d)); applySettings(); popUnder($('[data-act="settings"]'), settingsHtml()); return; }
      if (t.closest('[data-reset]')) { S = { ...DEF, focus: S.focus }; applySettings(); popUnder($('[data-act="settings"]'), settingsHtml()); return; }
      const rc = t.closest('[data-recolor]'), id = inPop.dataset.id;
      if (rc && id) { const [, h] = findH(id); h.color = rc.dataset.recolor; saveH(); $$(`mark.bk-hl[data-hl="${id}"]`).forEach(m => { m.className = m.className.replace(/hl-\w+/, 'hl-' + h.color); }); $$('[data-recolor]', inPop).forEach(b => b.setAttribute('aria-pressed', String(b === rc))); return; }
      if (t.closest('[data-hldel]') && id) { const [slug] = findH(id); H[slug] = H[slug].filter(x => x.id !== id); if (!H[slug].length) delete H[slug]; saveH(); unwrap(id); closePops(); refreshCount(); return; }
      if (t.closest('[data-hlclip]') && id) { const [slug, h] = findH(id); closePops(); window.pipClip && window.pipClip(h.text + (h.note ? '\n\n' + h.note : ''), 'book-' + slug); return; }
      if (t.closest('[data-goyourhl]')) { pendingYourHl = true; closePops(); if (route() === 'book') { $('#yourhl')?.scrollIntoView({ block: 'start' }); pendingYourHl = false; } return; }
      const g = t.closest('[data-goto]'); if (g) { closePops(); const m = $(`mark.bk-hl[data-hl="${g.dataset.goto}"]`); if (m) { m.scrollIntoView({ block: 'center' }); flash(m.dataset.hl); } return; }
      if (t.closest('[data-hlcopy]')) { navigator.clipboard.writeText(mdFor(slugNow(), H[slugNow()] || [])); t.textContent = 'Copied ✓'; return; }
      return;
    }
    const mark = t.closest('mark.bk-hl'); if (mark && !getSelection().toString()) { hlPopover(mark); return; }
    const nw = t.closest('[data-hlnew]'); if (nw) { addHighlight(nw.dataset.hlnew); return; }
    if (t.closest('[data-hlnote]')) { const h = addHighlight('sun'); if (h) { const m = $(`mark.bk-hl[data-hl="${h.id}"]`); if (m) { hlPopover(m); $('#hlNote')?.focus(); } } return; }
    if (t.closest('[data-hlsel]')) { const s = getSelection().toString().trim(); hideSelBar(); if (s && window.pipClip) { window.pipClip(s); getSelection().removeAllRanges(); } return; }
    if (t.closest('[data-hlcopyall]')) { const md = Object.entries(H).filter(([s, l]) => l.length && BK_IDX[s] != null).sort((a, b) => BK_IDX[a[0]] - BK_IDX[b[0]]).map(([s, l]) => mdFor(s, l)).join('\n'); navigator.clipboard.writeText('# My Rust Book highlights\n\n' + md); t.textContent = 'Copied ✓'; return; }
    const ga = t.closest('[data-goto-after]'); if (ga) { pendingFlash = ga.dataset.gotoAfter; return; }
    const rs = t.closest('[data-resume]'); if (rs) { pendingResume = rs.dataset.resume; return; }
    const run = t.closest('.rd-run'); if (run) { e.preventDefault(); runBox(run.closest('.bk-code')); return; }
    const ed = t.closest('.rd-edit'); if (ed) { toggleEdit(ed.closest('.bk-code')); return; }
    const rst = t.closest('.rd-reset'); if (rst) { const box = rst.closest('.bk-code'), code = $('pre code', box); if (ORIG.has(box)) code.innerHTML = ORIG.get(box); return; }
    if (t.closest('[data-closeout]')) { t.closest('.bk-out').remove(); return; }
    const ex = t.closest('[data-explain]'); if (ex) { explain(ex.dataset.explain); return; }
    const opt = t.closest('.rd-opt'); if (opt) { answer(opt); return; }
  });
  document.addEventListener('input', e => { const code = e.target.closest && e.target.closest('.bk-code.editing pre code'); if (code) { const c = code.closest('.bk-code').querySelector('.copy'); if (c) c.dataset.copy = code.textContent; } });
  let pendingFlash = null, pendingResume = null, pendingYourHl = false;
  function flash(id) { $$(`mark.bk-hl[data-hl="${id}"]`).forEach(m => { m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); }); }

  /* ---------------- after every render ---------------- */
  function after(r) {
    closePops(); hideSelBar(); paperAccent();
    if (speaking) stopSpeak();
    if (r === 'book') {
      bookHomeResume();
      const cred = $('#credits'); if (cred && !$('#yourhl')) cred.insertAdjacentHTML('beforebegin', allHighlightsHtml());
      if (pendingYourHl) requestAnimationFrame(() => $('#yourhl')?.scrollIntoView({ block: 'start' }));
      pendingYourHl = false;
      return;
    }
    if (!onPage()) return;
    const p = BK[BK_IDX[slugNow()]], g = bookChapterOf(p);
    const meta = $('.main .meta'); if (meta && !$('#rdBar')) meta.insertAdjacentHTML('afterend', toolbar(p));
    enhanceCode();
    applyHighlights(p);
    // quiz at the end of each numbered chapter
    if (g && g.key !== 'front' && g.pages[g.pages.length - 1] === p && BK_QUIZ[g.num] && !$('#quiz')) $('.bk-done')?.insertAdjacentHTML('beforebegin', quizHtml(g.num));
    const hasAnchor = location.hash.includes('~');
    if (pendingResume === p.slug && POS[p.slug] > .04) { const f = POS[p.slug]; requestAnimationFrame(() => scrollToFrac(f)); }
    else resumeChip(p, hasAnchor);
    if (pendingFlash) { const id = pendingFlash; requestAnimationFrame(() => { const m = $(`mark.bk-hl[data-hl="${id}"]`); if (m) { m.scrollIntoView({ block: 'center' }); flash(id); } }); }
    pendingFlash = pendingResume = null;
  }
  const orig = window.bookAfter;
  window.bookAfter = function (r) { orig(r); try { after(r); } catch (err) { console.error('reader', err); } };
  try { after((location.hash.slice(1) || 'start').split('~')[0]); } catch (err) { console.error('reader', err); }
})();
