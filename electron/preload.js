// The only bridge between the pages and the app: window controls, and Pip's Notes.
const { contextBridge, ipcRenderer } = require('electron');
const on = ch => fn => ipcRenderer.on(ch, (_e, v) => fn(v));

contextBridge.exposeInMainWorld('pipWindow', {
  getState: () => ipcRenderer.invoke('get-state'),
  setPinned: v => ipcRenderer.invoke('set-pinned', v),
  setOpacity: v => ipcRenderer.invoke('set-opacity', v),
  minimize: () => ipcRenderer.send('win-min'),
  toggleMaximize: () => ipcRenderer.send('win-max'),
  close: () => ipcRenderer.send('win-close'),
  onFocus: on('window-focus'),
  onState: on('window-state'),

  // notes: plain Markdown files in Documents\Pip's Rust Notes
  notes: (op, ...args) => ipcRenderer.invoke('notes', op, ...args),
  notesRoot: () => ipcRenderer.invoke('notes-root'),
  whoami: () => ipcRenderer.invoke('whoami'),
  openNotesFolder: () => ipcRenderer.send('notes-folder'),
  onNotesChanged: on('notes-changed'),
  popOut: p => ipcRenderer.send('notes-popout', p),
  popIn: p => ipcRenderer.send('notes-popin', p),
  notesWindowOpen: () => ipcRenderer.invoke('notes-window-open'),
  onNotesWindow: on('notes-window'),
  onNotesDock: on('notes-dock'),
  onNotesOpen: on('notes-open'),

  // the guide tells notes what it is showing; notes can send the guide somewhere
  setContext: c => ipcRenderer.send('set-context', c),
  getContext: () => ipcRenderer.invoke('get-context'),
  onContext: on('context'),
  setTheme: v => ipcRenderer.send('set-theme', v),
  getTheme: () => ipcRenderer.invoke('get-theme'),
  onTheme: on('theme'),
  clip: c => ipcRenderer.send('clip', c),
  onClip: on('clip'),
  openRoute: r => ipcRenderer.send('open-route', r),
  onNavigate: on('navigate'),

  // the Book's code blocks: run on the Rust Playground (or your own rustc offline), explain compiler errors
  runRust: req => ipcRenderer.invoke('run-rust', req),
  explainError: code => ipcRenderer.invoke('rustc-explain', code)
});
