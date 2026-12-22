'use strict';
// Farm2Table as its own desktop app: a thin window around the game folder, with its own copy of the browser engine.
const { app, BrowserWindow, protocol, session, shell, Menu, net, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const RELEASES = 'https://github.com/schoengarthruss-ops/Farm2Table/releases';
protocol.registerSchemesAsPrivileged([{ scheme: 'farm', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
if (process.env.F2T_USERDATA) app.setPath('userData', process.env.F2T_USERDATA);   // used by tests
app.setName('Farm2Table');
if (process.platform === 'win32') app.setAppUserModelId('Farm2Table');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const installed = fs.existsSync(path.join(__dirname, 'game'));
const gameDir = installed ? path.join(__dirname, 'game') : path.join(__dirname, '..', 'game');
const HOME = 'farm://app/';
let win = null;

if (!app.requestSingleInstanceLock()) app.quit();
else app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const stateFile = () => path.join(app.getPath('userData'), 'window.json');
const loadWindow = () => { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')) || {}; } catch { return {}; } };
const saveWindow = () => { try { const b = win.getNormalBounds(); fs.writeFileSync(stateFile(), JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height, max: win.isMaximized() })); } catch { } };

function createWindow() {
  const s = loadWindow();
  win = new BrowserWindow({
    x: s.x, y: s.y, width: s.w || 1280, height: s.h || 820, minWidth: 900, minHeight: 620, title: 'Farm2Table', show: false,
    backgroundColor: '#5a8f45', icon: path.join(gameDir, 'farm.ico'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  if (s.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveWindow);
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.loadURL(HOME + 'index.html');
}

// Asks GitHub once per start whether a newer version is out. Nothing is downloaded unless the player chooses to.
async function checkForUpdate() {
  if (!installed || process.env.F2T_USERDATA) return;
  try {
    const r = await net.fetch(RELEASES + '/latest/download/latest.json', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (!r.ok) return;
    const m = JSON.parse((await r.text()).replace(/^\uFEFF/, ''));
    if (!/^\d+\.\d+\.\d+$/.test(m.version) || !win) return;
    const nums = v => v.split('.').map(Number), a = nums(m.version), b = nums(app.getVersion());
    const newer = a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
    if (!newer) return;
    const { response } = await dialog.showMessageBox(win, { type: 'info', title: 'Update available', message: `Farm2Table ${m.version} is out.`,
      detail: String(m.notes || '').slice(0, 400) + '\n\nDownload Farm2TableSetup.exe and run it. Your save is kept.', buttons: ['Open download page', 'Later'], cancelId: 1 });
    if (response === 0) shell.openExternal(RELEASES + '/latest');
  } catch { }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('farm', async request => {
    const p = decodeURIComponent(new URL(request.url).pathname);
    const file = path.join(gameDir, p === '/' ? 'index.html' : p);
    if (!file.startsWith(gameDir + path.sep)) return new Response('Forbidden', { status: 403 });
    const res = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(res.headers); headers.set('cache-control', 'no-store');   // an update must never show old files
    return new Response(res.body, { status: res.status, headers });
  });
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(false));
  createWindow();
  setTimeout(checkForUpdate, 4000);
});
app.on('window-all-closed', () => app.quit());
