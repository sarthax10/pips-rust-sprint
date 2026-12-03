// Pip's Notes inside the guide: a resizable panel on the right, the title-bar button,
// "Clip to notes" for selected text, and telling the notes what page you're reading.
(function () {
  const api = window.pipWindow; if (!api || !window.PipNotes) return;
  const body = document.body, btn = document.getElementById('notesBtn'), rootEl = document.getElementById('notesRoot');
  const grip = document.getElementById('dockGrip'), clipBtn = document.getElementById('clipBtn');
  let mounted = null, winOpen = false;

  const w = +localStorage.getItem('pip-dock-w'); if (w) document.documentElement.style.setProperty('--dockw', w + 'px');

  async function dock(open, path) {
    body.classList.toggle('docked', open);
    btn.setAttribute('aria-pressed', String(open));
    localStorage.setItem('pip-dock', open ? '1' : '0');
    if (open) {
      if (!mounted) mounted = PipNotes.mount(rootEl, 'dock');
      await mounted;
      if (path) PipNotes.open(path);
      sendContext();
    } else if (mounted) { await mounted; PipNotes.flush(); }
  }
  async function toggle() {
    if (winOpen) return api.popOut(null);          // the pop-out window is open: bring it forward
    dock(!body.classList.contains('docked'));
  }
  btn.addEventListener('click', toggle);
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'N' || e.key === 'n')) { e.preventDefault(); toggle(); }
  });
  window.addEventListener('pipnotes-close', () => dock(false));
  api.onNotesDock(({ open, path }) => dock(open, path));
  api.onNotesWindow(open => { winOpen = open; btn.classList.toggle('ext', open); btn.title = open ? 'Notes are in their own window: click to bring it forward' : 'Notes (Ctrl+Shift+N) · from anywhere: Ctrl+Alt+N'; });
  api.notesWindowOpen().then(o => { winOpen = o; btn.classList.toggle('ext', o); if (!o && localStorage.getItem('pip-dock') === '1') dock(true); });
  api.onNavigate(r => { location.hash = r; });

  // resize the dock by dragging its left edge
  grip.addEventListener('pointerdown', e => {
    grip.setPointerCapture(e.pointerId); body.classList.add('dock-resizing');
    const move = ev => { const v = Math.round(Math.min(Math.max(300, innerWidth - ev.clientX), innerWidth - 320)); document.documentElement.style.setProperty('--dockw', v + 'px'); localStorage.setItem('pip-dock-w', v); };
    const up = () => { body.classList.remove('dock-resizing'); grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up);
  });

  // what the guide is showing, for "link this page" and clippings
  function sendContext() {
    const route = (location.hash.slice(1) || 'start').split('~')[0];
    let room = ''; try { room = ROOMS[curRoom].room; } catch (e) {}
    const c = { route, title: document.title.replace(/ · Pip’s Rust Sprint$/, '') || 'Pip’s Rust Sprint', room };
    api.setContext(c);
    if (mounted) PipNotes.setContext(c);
  }
  addEventListener('hashchange', () => setTimeout(sendContext, 30));
  setTimeout(sendContext, 50);

  // the pop-out window wears the same room colours as the guide
  const VARS = ['--paper', '--card', '--oat', '--oat2', '--text', '--soft', '--edge', '--rust', '--rust-dk', '--mustard', '--link', '--on-rust', '--code-bg', '--f-display', '--fw', '--h1s', '--pat', '--pat-size'];
  let tt = 0;
  function sendTheme() { clearTimeout(tt); tt = setTimeout(() => { const cs = getComputedStyle(document.documentElement), o = {}; for (const v of VARS) { const x = cs.getPropertyValue(v).trim(); if (x) o[v] = x; } api.setTheme(o); }, 120); }
  new MutationObserver(sendTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] });
  sendTheme();

  // select text in the guide → "Clip to notes"
  const main = document.getElementById('main');
  let pending = null;
  document.addEventListener('mouseup', e => {
    if (e.target.closest('#clipBtn')) return;
    setTimeout(() => {
      const sel = getSelection(), text = sel ? sel.toString().trim() : '';
      if (!text || text.length < 3 || !sel.rangeCount || !main.contains(sel.anchorNode)) { clipBtn.hidden = true; return; }
      const r = sel.getRangeAt(0).getBoundingClientRect();
      pending = text;
      clipBtn.style.left = Math.min(Math.max(r.left + r.width / 2, 80), innerWidth - 80) + 'px';
      clipBtn.style.top = Math.max(r.top - 8, 90) + 'px';
      clipBtn.hidden = false;
    }, 10);
  });
  addEventListener('scroll', () => { clipBtn.hidden = true; }, { passive: true });
  clipBtn.addEventListener('mousedown', e => e.preventDefault());
  // Send a quote to the notes (the pop-out window if it's open, otherwise the dock). Also used by the Book's highlights.
  async function sendClip(text, route) {
    route = route || (location.hash.slice(1) || 'start').split('~')[0];
    const c = { text, route, title: document.title.replace(/ · Pip’s Rust Sprint$/, '') };
    if (await api.notesWindowOpen()) api.clip(c);
    else { await dock(true); PipNotes.clip(c); }
  }
  window.pipClip = sendClip;
  clipBtn.addEventListener('click', async () => {
    clipBtn.hidden = true; if (!pending) return;
    await sendClip(pending);
    getSelection().removeAllRanges();
  });
})();
