// Builds src/index.html from the guide page (src/guide.html) plus the desktop title bar.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'src');
let guide = fs.readFileSync(path.join(src, 'guide.html'), 'utf8');

function swap(a, b, all = false) {
  const n = guide.split(a).length - 1;
  if (all ? n < 1 : n !== 1) throw new Error(`expected ${all ? '1+' : 'exactly 1'} match for: ${a.slice(0, 60)} (found ${n})`);
  guide = all ? guide.split(a).join(b) : guide.replace(a, () => b);
}

// Offline fonts instead of Google Fonts.
guide = guide.replace(/<link rel="preconnect"[^>]*>\n?/g, '');
guide = guide.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts/fonts.css">');
guide = guide.replace(/<meta name="claude:viewport-fit-sides"[^>]*>\n?/, '');
// Wording for a desktop app.
swap('Progress saved in this browser', 'Progress saved on this computer', true);
swap('Wipe all progress on this device and in your account.', 'Wipe all progress saved on this computer.');

// ---------- The Rust Book (src/book.js, src/book.css, src/book-data.js from scripts/book.js) ----------
// Book pages count as XP items (but not as concepts).
swap('BOSSES.forEach(b=>ALL_ITEMS.push({id:b.id,xp:b.xp,boss:true}));',
     'BOSSES.forEach(b=>ALL_ITEMS.push({id:b.id,xp:b.xp,boss:true}));\nBOOK_ITEMS().forEach(i=>ALL_ITEMS.push(i));');
swap('filter(k=>ITEM[k]&&!ITEM[k].quest&&!ITEM[k].boss)', 'filter(k=>ITEM[k]&&!ITEM[k].quest&&!ITEM[k].boss&&!ITEM[k].book)');
swap('filter(i=>!i.quest&&!i.boss)', 'filter(i=>!i.quest&&!i.boss&&!i.book)');
// Book pages borrow the theme of the room that teaches the same topic.
swap("curRoom=ROOMS[route]?route:'start'", "curRoom=ROOMS[route]?route:(bookRoom(route)||'start')");
// Sidebar: a link to the Book, and the Book's own contents while reading it.
swap("const cur=location.hash.slice(1)||'start';\n", "const cur=(location.hash.slice(1)||'start').split('~')[0];\n  if(bookSidebar(q,location.hash.slice(1).split('~')[0]))return;\n");
swap(`<a href="#library" class="\${cur==='library'?'on':''}"><span class="n">❏</span>Resource library</a>`,
     `<a href="#library" class="\${cur==='library'?'on':''}"><span class="n">❏</span>Resource library</a><a href="#book"><span class="n">¶</span>The Rust Book<span class="pill" style="margin-left:auto">\${bookRead()}/\${BK.length}</span></a>`);
// Routes.
swap("else if(route==='plan'){", "else if(isBookRoute(route)){main.innerHTML=viewBook(route);tocItems=bookTocItems(route);document.title=bookTitle(route)+' · Pip’s Rust Sprint'}\n  else if(route==='plan'){");
swap('  closeMenu();\n}', '  closeMenu();\n  bookAfter(route);\n}');
// Links to doc.rust-lang.org/book in the curriculum open the in-app Book.
swap('<a class="r" href="${x.u}" target="_blank" rel="noopener">', '<a class="r" ${bookLink(x.u)}>');
swap('<h2 id="learn">Where to learn it</h2>', '<h2 id="learn">Where to learn it</h2>\n  ${bookShelfFor(c)}');
// XP toast for pages.
swap("else if(e.target.checked&&(ITEM[id].quest||ITEM[id].boss))", "else if(e.target.checked&&ITEM[id].book)toast('+'+ITEM[id].xp+' XP','Page read. Pinch turns the page for you.','delighted');\n  else if(e.target.checked&&(ITEM[id].quest||ITEM[id].boss))");
// Trophies for reading.
swap("    pip:`<g transform", "    book:`<path d=\"M30 40 q15 -8 30 0 v40 q-15 -8 -30 0z M60 40 q15 -8 30 0 v40 q-15 -8 -30 0z\" fill=\"${P.cream}\" stroke=\"${P.ink}\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M38 50 h14 M38 60 h14 M68 50 h14 M68 60 h14\" stroke=\"${P.ink}\" stroke-width=\"3\" stroke-linecap=\"round\"/>`,\n    pip:`<g transform");
swap("ok:()=>!!state.done['q-specialty']}\n];",
     "ok:()=>!!state.done['q-specialty']},\n {id:'bk10',name:'Bookworm',d:'Read 10 pages of the Rust Book',art:['book','#C3CDA9'],ok:()=>bookRead()>=10},\n {id:'bk50',name:'Dog-Eared',d:'Read 50 pages of the Rust Book',art:['book','#EFD48B'],ok:()=>bookRead()>=50},\n {id:'bkall',name:'Cover to Cover',d:'Read the whole Rust Book',art:['book','#C4714E'],ok:()=>bookRead()>=BK.length}\n];");

const split = guide.indexOf('<svg width="0" height="0"');
if (split < 0) throw new Error('could not find the body start');
const head = guide.slice(0, split), body = guide.slice(split);

const APP_CSS = `<style>
/* the reset the artifact viewer used to provide */
body{margin:0}
img{max-width:100%}
[hidden]{display:none!important}
/* ---------- desktop title bar ---------- */
:root{--tb:38px}
html{scroll-padding-top:calc(var(--top) + var(--tb) + 16px)}
body{padding-top:var(--tb)}
body::before{display:none}
.top{top:var(--tb)!important}
.side,.toc{top:calc(var(--top) + var(--tb))!important}
.side{height:calc(100vh - var(--top) - var(--tb))!important}
@media (max-width:860px){.side{height:auto!important}}
.titlebar{position:fixed;inset:0 0 auto 0;height:var(--tb);z-index:100;display:flex;align-items:center;gap:10px;
  padding-left:12px;padding-right:10px;
  background:var(--card);border-bottom:2.5px solid var(--edge);-webkit-app-region:drag;user-select:none;color:var(--text);transition:background-color .4s}
.titlebar img{width:26px;height:26px;flex:none;filter:drop-shadow(1px 1px 0 var(--edge))}
.tb-name{font-family:"Cherry Bomb One",var(--f-body);font-size:1rem;line-height:1;white-space:nowrap}
.tb-room{font:700 .8rem var(--f-body);color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tb-room::before{content:"· ";color:var(--rust)}
.tb-gap{flex:1;min-width:8px}
.tb-ctl{-webkit-app-region:no-drag;display:flex;align-items:center;gap:6px;flex:none}
.tb-op{display:flex;align-items:center;gap:6px;padding:2px 8px 2px 6px;border:2px solid var(--edge);border-radius:99px;background:var(--paper)}
.tb-op svg{width:15px;height:15px;flex:none}
.tb-op output{font:800 .72rem var(--f-body);font-variant-numeric:tabular-nums;width:3.1em;text-align:right;color:var(--soft)}
#opacity{-webkit-appearance:none;appearance:none;width:92px;height:8px;border:2px solid var(--edge);border-radius:99px;background:linear-gradient(90deg,var(--rust) var(--fill,100%),var(--oat) var(--fill,100%));margin:0}
#opacity::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:var(--mustard);border:2.5px solid var(--edge);box-shadow:1px 1px 0 var(--edge)}
#opacity:focus-visible{outline:3px solid var(--mustard);outline-offset:3px}
.tb-btn{display:grid;place-items:center;width:30px;height:28px;border:2px solid var(--edge);border-radius:9px;background:var(--paper);color:var(--text);padding:0}
.tb-btn svg{width:17px;height:17px;transition:transform .2s}
.tb-btn[aria-pressed="true"]{background:var(--mustard);color:#33261E;box-shadow:inset 0 -3px 0 color-mix(in srgb,#33261E 25%,transparent)}
.tb-btn[aria-pressed="true"] svg{transform:rotate(-35deg)}
.tb-btn:hover{background:var(--oat)}
.tb-btn[aria-pressed="true"]:hover{background:var(--mustard)}
/* mac-style traffic lights, inked like Pip's world */
.lights{-webkit-app-region:no-drag;display:flex;align-items:center;gap:8px;margin-right:4px;flex:none}
.light{width:15px;height:15px;padding:0;border-radius:50%;border:2px solid var(--edge);display:grid;place-items:center;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}
.light.close{background:#FF5F57}.light.min{background:#FEBC2E}.light.max{background:#28C840}
.light svg{width:9px;height:9px;opacity:0;transition:opacity .12s}
.lights:hover .light svg,.light:focus-visible svg{opacity:1}
.light:active{filter:brightness(.82)}
.titlebar.blurred .light{background:var(--oat2);box-shadow:none}
.titlebar.blurred .lights:hover .light.close{background:#FF5F57}
.titlebar.blurred .lights:hover .light.min{background:#FEBC2E}
.titlebar.blurred .lights:hover .light.max{background:#28C840}
@media (max-width:640px){.tb-room{display:none}}
@media (max-width:470px){.tb-name{display:none}#opacity{width:64px}}
@media (max-width:390px){.tb-op output{display:none}}
/* ---------- Pip's Notes, docked on the right ---------- */
:root{--dockw:440px}
#notesDock{position:fixed;top:var(--tb);right:0;bottom:0;width:min(var(--dockw),100vw);z-index:90;border-left:3px solid var(--edge);box-shadow:-5px 0 0 color-mix(in srgb,var(--edge) 25%,transparent);display:none}
body.docked #notesDock{display:block}
body.docked{padding-right:var(--dockw)}
body.docked .bk-bar{right:var(--dockw)}
body.docked .toast{right:calc(var(--dockw) + 16px)}
@media (max-width:900px){body.docked{padding-right:0}body.docked .bk-bar{right:0}body.docked .toast{right:16px}}
#notesRoot{height:100%}
@media (max-width:1560px){body.docked .shell{grid-template-columns:250px minmax(0,1fr)}body.docked .toc{display:none}}
@media (max-width:1180px){body.docked .shell{grid-template-columns:minmax(0,1fr)}}
#dockGrip{position:absolute;left:-7px;top:0;bottom:0;width:12px;z-index:30;cursor:col-resize}
#dockGrip::after{content:"";position:absolute;left:4px;top:50%;width:4px;height:46px;margin-top:-23px;border-radius:99px;background:var(--oat2);border:1.5px solid var(--edge);opacity:0;transition:opacity .15s}
#dockGrip:hover::after,body.dock-resizing #dockGrip::after{opacity:1}
body.dock-resizing{user-select:none}
#notesBtn{width:auto;padding:0 9px;gap:6px;display:flex;font:800 .78rem var(--f-body)}
#notesBtn[aria-pressed="true"]{background:var(--teal);color:#1d2a28}
#notesBtn.ext::after{content:"";width:7px;height:7px;border-radius:50%;background:var(--rust);border:1.5px solid var(--edge)}
@media (max-width:560px){#notesBtn span{display:none}}
.clipbtn{position:fixed;z-index:95;display:flex;align-items:center;gap:6px;padding:5px 11px;border:2.5px solid var(--edge);border-radius:11px;background:var(--mustard);color:#33261E;font:800 .82rem var(--f-body);box-shadow:3px 3px 0 var(--edge);transform:translate(-50%,-100%) rotate(-1.5deg)}
.clipbtn svg{width:15px;height:15px}
.clipbtn:hover{transform:translate(-50%,-104%) rotate(0)}
</style>`;

const TITLEBAR = `<div class="titlebar" id="titlebar">
  <div class="lights">
    <button class="light close" id="tlClose" title="Close" aria-label="Close"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="#4D0000" stroke-width="1.6" stroke-linecap="round"/></svg></button>
    <button class="light min" id="tlMin" title="Minimise" aria-label="Minimise"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5h6" stroke="#995700" stroke-width="1.7" stroke-linecap="round"/></svg></button>
    <button class="light max" id="tlMax" title="Maximise" aria-label="Maximise"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.6 6.8V2.6h4.2zM7.4 3.2v4.2H3.2z" fill="#006500"/></svg></button>
  </div>
  <img src="logo.svg" alt="">
  <span class="tb-name">Pip's Rust Sprint</span>
  <span class="tb-room" id="tbRoom">The Lobby</span>
  <span class="tb-gap"></span>
  <div class="tb-ctl">
    <label class="tb-op" title="Window opacity (Ctrl+Shift+↑ / ↓)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 5 7 8.5 7 12a7 7 0 0 1-14 0c0-3.5 3-7 7-12z" fill="var(--teal)" stroke="var(--edge)" stroke-width="2.2" stroke-linejoin="round"/></svg>
      <input id="opacity" type="range" min="25" max="100" step="5" value="100" aria-label="Window opacity">
      <output id="opacityOut" for="opacity">100%</output>
    </label>
    <button class="tb-btn" id="notesBtn" aria-pressed="false" title="Notes (Ctrl+Shift+N) · from anywhere: Ctrl+Alt+N">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h10l3 3v15H6z" fill="var(--sticky)"/><path d="M9 9h7M9 13h7M9 17h4"/></svg><span>Notes</span>
    </button>
    <button class="tb-btn" id="pinBtn" aria-pressed="false" title="Keep on top of other windows (Ctrl+Shift+P)" aria-label="Keep window on top">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l-1 6 4 4H6l4-4z" fill="var(--rust)"/><path d="M12 13v8"/></svg>
    </button>
  </div>
</div>`;

const APP_JS = `<script>
(function(){
  const api = window.pipWindow; if (!api) return;
  const slider = document.getElementById('opacity'), out = document.getElementById('opacityOut'), pin = document.getElementById('pinBtn');
  function showOpacity(o){ const p = Math.round(o*100); slider.value = p; out.textContent = p + '%'; slider.style.setProperty('--fill', ((p-25)/75*100) + '%'); }
  function showState(s){ showOpacity(s.opacity); pin.setAttribute('aria-pressed', String(s.pinned)); pin.title = s.pinned ? 'Pinned on top (Ctrl+Shift+P to unpin)' : 'Keep on top of other windows (Ctrl+Shift+P)'; }
  api.getState().then(showState); api.onState(showState);
  slider.addEventListener('input', () => { showOpacity(slider.value/100); api.setOpacity(slider.value/100); });
  slider.addEventListener('wheel', e => { e.preventDefault(); const v = Math.min(100, Math.max(25, +slider.value + (e.deltaY < 0 ? 5 : -5))); showOpacity(v/100); api.setOpacity(v/100); }, { passive:false });
  pin.addEventListener('click', () => api.setPinned(pin.getAttribute('aria-pressed') !== 'true').then(showState));
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey && e.shiftKey)) return;
    if (e.key === 'P' || e.key === 'p') { e.preventDefault(); pin.click(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = Math.min(100, Math.max(25, +slider.value + (e.key === 'ArrowUp' ? 10 : -10))); showOpacity(v/100); api.setOpacity(v/100); }
  });
  // Traffic lights: close, minimise, maximise. They grey out when the window loses focus, like on a Mac.
  document.getElementById('tlClose').addEventListener('click', () => api.close());
  document.getElementById('tlMin').addEventListener('click', () => api.minimize());
  document.getElementById('tlMax').addEventListener('click', () => api.toggleMaximize());
  const bar = document.getElementById('titlebar');
  api.onFocus(f => bar.classList.toggle('blurred', !f));
  // The title bar shows the current room's name.
  let raf = 0;
  function sync(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    try { document.getElementById('tbRoom').textContent = ROOMS[curRoom].room; } catch (e) {}
  }); }
  new MutationObserver(sync).observe(document.documentElement, { attributes:true, attributeFilter:['style','data-theme'] });
  sync();
})();
</script>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: file:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'none'">
${head}<link rel="stylesheet" href="book.css"><link rel="stylesheet" href="reader.css"><link rel="stylesheet" href="notes.css">${APP_CSS}
</head>
<body>
${TITLEBAR}
<script src="book-data.js"></script>
<script src="book-quiz.js"></script>
<script src="book.js"></script>
${body}
<div id="notesDock" aria-label="Pip's Notes"><div id="dockGrip" title="Drag to resize"></div><div id="notesRoot"></div></div>
<button class="clipbtn" id="clipBtn" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>Clip to notes</button>
${APP_JS}
<script src="notes.bundle.js"></script>
<script src="notes-dock.js"></script>
<script src="reader.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(src, 'index.html'), html);
console.log('index.html written,', html.length, 'bytes');
