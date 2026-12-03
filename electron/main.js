// Pip's Rust Sprint — desktop shell.
// Two frameless windows: the guide, and Pip's Notes (which can also sit docked inside the guide).
// Both have pin-on-top and opacity controls in their own title bars.
const { app, BrowserWindow, ipcMain, shell, screen, Menu, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const { createStore } = require('./notes-store');

const ROOT = path.join(__dirname, '..');   // the project root: src/ and build/ live there
const MIN_W = 340, MIN_H = 420;
const SETTINGS = () => path.join(app.getPath('userData'), 'window.json');

app.setAppUserModelId('pip.rust.sprint');
// Snapshot runs use a throwaway profile so they never touch real progress or clash with the open app.
if (process.env.PIP_SNAPSHOT) app.setPath('userData', path.join(app.getPath('temp'), 'pip-snapshot-profile'));
if (!app.requestSingleInstanceLock()) { app.quit(); }

function readSettings() {
  try { return JSON.parse(fs.readFileSync(SETTINGS(), 'utf8')); } catch { return {}; }
}
let settings = readSettings();
let saveTimer = null;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(SETTINGS(), JSON.stringify(settings, null, 2)); } catch {}
  }, 300);
}

// Keep a window on a screen that still exists (monitors get unplugged).
function safeBounds(b, def) {
  if (!b) return def;
  const visible = screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return b.x < a.x + a.width - 60 && b.x + b.width > a.x + 60 && b.y >= a.y - 10 && b.y < a.y + a.height - 60;
  });
  return visible ? b : { width: b.width || def.width, height: b.height || def.height };
}
function clampOpacity(v) { return Math.min(1, Math.max(0.25, Number(v) || 1)); }

// Per-window settings live under these keys: the guide uses the old top-level ones.
const KEYS = { main: { bounds: 'bounds', max: 'maximized', op: 'opacity', pin: 'pinned' }, notes: { bounds: 'notesBounds', max: 'notesMaximized', op: 'notesOpacity', pin: 'notesPinned' } };
const kindOf = w => (w === notesWin ? 'notes' : 'main');

function guard(w) {
  // Links to docs, books and videos open in the real browser, never inside the app.
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  w.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
}
function rememberer(w) {
  const k = KEYS[kindOf(w)];
  const remember = () => {
    if (w.isDestroyed() || w.isMinimized()) return;
    settings[k.max] = w.isMaximized();
    if (!settings[k.max]) settings[k.bounds] = w.getBounds();
    saveSettings();
  };
  w.on('resize', remember);
  w.on('move', remember);
  w.on('maximize', () => { remember(); sendState(w); });
  w.on('unmaximize', () => { remember(); sendState(w); });
  w.on('focus', () => w.webContents.send('window-focus', true));
  w.on('blur', () => w.webContents.send('window-focus', false));
}
function baseWindow(kind, def, extra) {
  const k = KEYS[kind];
  const w = new BrowserWindow({
    ...safeBounds(settings[k.bounds], def),
    title: kind === 'notes' ? "Pip's Notes" : "Pip's Rust Sprint",
    icon: path.join(ROOT, 'build', 'icon.ico'),
    backgroundColor: '#F6EDDC',
    frame: false,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, spellcheck: kind === 'notes' },
    ...extra
  });
  w.setOpacity(clampOpacity(settings[k.op] ?? 1));
  if (settings[k.pin]) w.setAlwaysOnTop(true, 'floating');
  if (settings[k.max]) w.maximize();
  guard(w);
  return w;
}

let win, notesWin = null;
function createWindow() {
  win = baseWindow('main', { width: 1180, height: 820 }, { minWidth: MIN_W, minHeight: MIN_H });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(ROOT, 'src', 'index.html'));
  win.once('ready-to-show', () => win.show());
  rememberer(win);
  win.on('closed', () => { if (notesWin && !notesWin.isDestroyed()) notesWin.close(); });
  if (process.env.PIP_SNAPSHOT && !process.env.PIP_NOTES_WINDOW) { logConsole(win); snapshot(win); }
  if (process.env.PIP_NOTES_WINDOW) openNotesWindow(process.env.PIP_NOTES_PATH || null);
}

function openNotesWindow(openPath) {
  if (notesWin && !notesWin.isDestroyed()) {
    if (openPath) notesWin.webContents.send('notes-open', openPath);
    if (notesWin.isMinimized()) notesWin.restore();
    notesWin.show(); notesWin.focus();
    return;
  }
  notesWin = baseWindow('notes', { width: 560, height: 760 }, { minWidth: 300, minHeight: 280 });
  notesWin.loadFile(path.join(ROOT, 'src', 'notes.html'), { query: openPath ? { open: openPath } : {} });
  notesWin.once('ready-to-show', () => notesWin.show());
  rememberer(notesWin);
  notesWin.on('closed', () => { notesWin = null; tellMain('notes-window', false); });
  tellMain('notes-window', true);
  if (process.env.PIP_SNAPSHOT && process.env.PIP_NOTES_WINDOW) { logConsole(notesWin); snapshot(notesWin); }
}
function tellMain(ch, v) { if (win && !win.isDestroyed()) win.webContents.send(ch, v); }
function tellNotes(ch, v) { if (notesWin && !notesWin.isDestroyed()) notesWin.webContents.send(ch, v); }

/* ---------- window controls (work for whichever window asks) ---------- */
const from = e => BrowserWindow.fromWebContents(e.sender);
function state(w) { return { pinned: w.isAlwaysOnTop(), opacity: w.getOpacity(), maximized: w.isMaximized() }; }
function sendState(w) { if (w && !w.isDestroyed()) w.webContents.send('window-state', state(w)); }
ipcMain.handle('get-state', e => state(from(e)));
ipcMain.handle('set-pinned', (e, on) => {
  const w = from(e); w.setAlwaysOnTop(!!on, 'floating');
  settings[KEYS[kindOf(w)].pin] = !!on; saveSettings(); sendState(w);
  return state(w);
});
ipcMain.handle('set-opacity', (e, v) => {
  const w = from(e), o = clampOpacity(v); w.setOpacity(o);
  settings[KEYS[kindOf(w)].op] = o; saveSettings();
  return state(w);
});
ipcMain.on('win-min', e => from(e).minimize());
ipcMain.on('win-max', e => { const w = from(e); w.isMaximized() ? w.unmaximize() : w.maximize(); });
ipcMain.on('win-close', e => from(e).close());

/* ---------- notes ---------- */
const NOTES_ROOT = process.env.PIP_SNAPSHOT ? path.join(app.getPath('temp'), 'pip-snapshot-notes') : path.join(app.getPath('documents'), "Pip's Rust Notes");
const store = createStore(NOTES_ROOT);
const READ_OPS = new Set(['list', 'read', 'listTrash', 'getMeta', 'getCards']);
const OPS = new Set([...READ_OPS, 'write', 'create', 'rename', 'move', 'trash', 'restore', 'emptyTrash', 'createFolder', 'renameFolder', 'deleteFolder', 'setMeta', 'setCard', 'saveImage']);
let quietUntil = 0;
function broadcast(msg) { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send('notes-changed', msg); }
ipcMain.handle('notes', (e, op, ...args) => {
  if (!OPS.has(op)) throw new Error('unknown notes operation ' + op);
  const out = store[op](...args);
  if (!READ_OPS.has(op) && op !== 'setCard') { quietUntil = Date.now() + 700; broadcast({ by: e.sender.id, op, path: args[0], result: out }); }
  return out;
});
ipcMain.handle('notes-root', () => NOTES_ROOT);
ipcMain.handle('whoami', e => e.sender.id);
ipcMain.on('notes-folder', () => shell.openPath(NOTES_ROOT));
// Edits made outside the app (VS Code, Obsidian, Git) show up live.
let watchTimer = null;
function watchNotes() {
  try {
    fs.mkdirSync(NOTES_ROOT, { recursive: true });
    fs.watch(NOTES_ROOT, { recursive: true }, (_t, f) => {
      if (!f || /^\.pip|^\.trash/.test(f) || Date.now() < quietUntil) return;
      clearTimeout(watchTimer); watchTimer = setTimeout(() => broadcast({ by: 0, op: 'external', path: String(f).split(path.sep).join('/') }), 250);
    });
  } catch {}
}

// Pop out / pop back in.
ipcMain.on('notes-popout', (_e, p) => { openNotesWindow(p); tellMain('notes-dock', { open: false }); });
ipcMain.on('notes-popin', (e, p) => { tellMain('notes-dock', { open: true, path: p }); const w = from(e); if (w === notesWin) w.close(); if (win) { win.show(); win.focus(); } });
ipcMain.handle('notes-window-open', () => !!(notesWin && !notesWin.isDestroyed()));

// What the guide is showing, so notes can link to it and clip from it.
let context = null;
ipcMain.on('set-context', (_e, c) => { context = c; tellNotes('context', c); });
ipcMain.handle('get-context', () => context);
ipcMain.on('set-theme', (_e, vars) => { settings.notesTheme = vars; saveSettings(); tellNotes('theme', vars); });
ipcMain.handle('get-theme', () => settings.notesTheme || null);
ipcMain.on('clip', (_e, c) => { if (notesWin && !notesWin.isDestroyed()) { tellNotes('clip', c); notesWin.showInactive(); } });
ipcMain.on('open-route', (_e, route) => { tellMain('navigate', route); if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });

/* ---------- snapshots for development: PIP_SNAPSHOT=path.png ---------- */
function logConsole(w) { w.webContents.on('console-message', e => { const m = e.message ?? e; if (e.level === 'error' || e.level === 3) console.log('[page]', m); }); }
function snapshot(w) {
  const out = process.env.PIP_SNAPSHOT;
  const route = process.env.PIP_ROUTE || '';
  w.setBounds({ width: Number(process.env.PIP_W || 1180), height: Number(process.env.PIP_H || 820) });
  w.webContents.once('did-finish-load', async () => {
    if (route) await w.webContents.executeJavaScript(`location.hash='${route}'`);
    if (process.env.PIP_JS) { await new Promise(r => setTimeout(r, 900)); await w.webContents.executeJavaScript(process.env.PIP_JS); }
    setTimeout(async () => {
      const img = await w.webContents.capturePage();
      fs.writeFileSync(out, img.toPNG());
      app.quit();
    }, Number(process.env.PIP_WAIT || 2500));
  });
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});
app.whenReady().then(() => {
  createWindow();
  watchNotes();
  // Ctrl+Alt+N from anywhere (VS Code, the browser): show or hide the notes window.
  try {
    globalShortcut.register('CommandOrControl+Alt+N', () => {
      if (notesWin && !notesWin.isDestroyed() && notesWin.isFocused()) notesWin.minimize();
      else { openNotesWindow(null); tellMain('notes-dock', { open: false }); }
    });
  } catch {}
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
