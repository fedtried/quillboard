// Quillboard's desktop app. It shows the built site in its own window and handles updates.
// Books are kept in the window's own storage. Updating only ever replaces the site's files.
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, session, shell, net } = require('electron');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const updates = require('./updates.cjs');

// The address must never change: storage belongs to it, so a new one would show an empty bookshelf.
const ORIGIN = 'app://quillboard';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Running from source uses its own storage, so testing never touches real books.
if (process.env.QUILLBOARD_DATA) app.setPath('userData', process.env.QUILLBOARD_DATA);
else app.setPath('userData', path.join(app.getPath('appData'), app.isPackaged ? 'Quillboard' : 'Quillboard-dev'));
updates.setup({ data: app.getPath('userData'), bundled: path.join(__dirname, '..', app.isPackaged ? 'bundle' : 'build'), fetch: (...a) => net.fetch(...a) });

const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'self'";
let win = null;

async function serve(request) {
  const url = new URL(request.url);
  if (url.host !== 'quillboard') return new Response('Not found', { status: 404 });
  const site = path.join(updates.active().dir, 'site');
  let file = path.join(site, path.normalize(decodeURIComponent(url.pathname)));
  if (!file.startsWith(site + path.sep)) return new Response('Not found', { status: 404 });
  // Pages such as /book/x/chapter/y are drawn by the app itself, so they all get index.html.
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(file)) return new Response('Not found', { status: 404 });
    file = path.join(site, 'index.html');
  }
  const res = await net.fetch(pathToFileURL(file).toString());
  const headers = new Headers(res.headers);
  headers.set('Content-Security-Policy', CSP);
  headers.set('Cache-Control', 'no-cache');
  return new Response(res.body, { status: res.status, headers });
}

const boundsFile = () => path.join(app.getPath('userData'), 'window.json');
function savedBounds() {
  try { const { width, height, x, y } = JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); return { width, height, x, y }; } catch { return { width: 1360, height: 880 }; }
}
const openOutside = (url) => { if (/^(https?|mailto):/i.test(url)) void shell.openExternal(url); };

function createWindow() {
  win = new BrowserWindow({
    ...savedBounds(), minWidth: 760, minHeight: 520, title: 'Quillboard', backgroundColor: '#f6f6f4', show: !process.env.QUILLBOARD_HIDDEN,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  const page = win.webContents;
  // Only the print preview (a blank page we fill in) may open a window. Web links go to the normal browser.
  page.setWindowOpenHandler(({ url }) => {
    if (url === '' || url === 'about:blank') return { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 900, title: 'Print preview' } };
    openOutside(url);
    return { action: 'deny' };
  });
  page.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); openOutside(url); } });
  page.on('context-menu', (_e, p) => {
    const items = p.dictionarySuggestions.map((s) => ({ label: s, click: () => page.replaceMisspelling(s) }));
    if (p.misspelledWord) items.push({ label: 'Learn spelling', click: () => page.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
    if (p.isEditable) items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { type: 'separator' }, { role: 'selectAll' });
    else if (p.selectionText) items.push({ role: 'copy' });
    if (items.length) Menu.buildFromTemplate(items).popup();
  });

  let finished = false;
  win.on('close', (e) => {
    if (finished) return;
    e.preventDefault();
    fs.writeFile(boundsFile(), JSON.stringify(win.getNormalBounds()), () => undefined);
    const done = () => { if (finished) return; finished = true; win?.destroy(); if (quitting) app.quit(); };
    ipcMain.once('closed', done);
    page.send('closing');
    setTimeout(done, 5000); // never get stuck if the page has crashed
  });
  win.on('closed', () => { win = null; });
  void win.loadURL(ORIGIN + '/');
}

/** Answer the page, turning failures into something readable. */
function handle(name, fn) {
  ipcMain.handle(name, async (e, ...args) => {
    if (!e.senderFrame?.url.startsWith(ORIGIN + '/')) return { error: 'Not allowed.' };
    try { return { value: await fn(...args) }; } catch (err) {
      console.error(name, err);
      return { error: err instanceof updates.Problem ? err.message : 'Something went wrong. Nothing was changed.' };
    }
  });
}

let quitting = false;
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  void app.whenReady().then(() => {
    protocol.handle('app', serve);
    // The page may use the folder you pick for backups. It never needs the camera, location and so on.
    const allowed = new Set(['fileSystem', 'clipboard-sanitized-write', 'clipboard-read', 'persistent-storage']);
    session.defaultSession.setPermissionCheckHandler((_w, permission, origin) => allowed.has(permission) && origin.startsWith(ORIGIN));
    session.defaultSession.setPermissionRequestHandler((w, permission, cb) => cb(allowed.has(permission) && w.getURL().startsWith(ORIGIN + '/')));
    handle('version', () => updates.info());
    handle('check', () => updates.check());
    handle('update', () => updates.update());
    handle('save-copy', (batch, id, json) => updates.saveCopy(batch, id, json));
    Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []), { role: 'fileMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]));
    try { updates.active(); } catch (e) { dialog.showErrorBox("Quillboard couldn't start", e.message); return app.quit(); }
    createWindow();
    app.on('activate', () => { if (!win) createWindow(); });
  });
}
