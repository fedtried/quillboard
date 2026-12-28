// The only things the page can ask the desktop app to do.
const { contextBridge, ipcRenderer } = require('electron');

async function call(name, ...args) {
  const { error, value } = await ipcRenderer.invoke(name, ...args);
  if (error) throw new Error(error);
  return value;
}

contextBridge.exposeInMainWorld('quillboard', {
  version: () => call('version'),
  check: () => call('check'),
  update: () => call('update'),
  saveCopy: (batch, bookId, json) => call('save-copy', batch, bookId, json),
  /** Runs before the window closes, so text that is still being saved isn't lost. */
  onClosing: (finish) => ipcRenderer.on('closing', async () => { try { await finish(); } finally { ipcRenderer.send('closed'); } }),
});
