'use strict';
// Farm2Table as its own desktop app: a thin window around the game folder, with its own copy of the browser engine.
const { app, BrowserWindow, protocol, session, shell, Menu, net, dialog, ipcMain, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const RELEASES = 'https://github.com/schoengarthruss-ops/Farm2Table/releases';
const DISCORD = 'https://discord.gg/DMceEVCW59';   // the community server's invite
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
const saveWindow = () => { try { const b = win.getNormalBounds(); fs.writeFileSync(stateFile(), JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height, max: win.isMaximized(), full: win.isFullScreen() })); } catch { } };

// ---- screen size, asked for from the settings window --------------------------
const SIZES = ['1024x640', '1280x820', '1600x900', '1920x1080'];
const fromGame = e => !!win && e.sender === win.webContents && !!e.senderFrame?.url.startsWith(HOME);
function screenInfo() {
  const area = require('electron').screen.getDisplayMatching(win.getBounds()).workAreaSize, [width, height] = win.getContentSize();
  return { full: win.isFullScreen(), width, height, maxWidth: area.width, maxHeight: area.height, version: installed ? app.getVersion() : '' };
}
ipcMain.handle('screen', e => (fromGame(e) ? screenInfo() : null));
ipcMain.handle('set-screen', (e, mode) => {
  if (!fromGame(e)) return;
  if (mode === 'full') { win.setFullScreen(true); return; }
  if (!SIZES.includes(mode)) return;
  const [w, h] = mode.split('x').map(Number);
  const apply = () => { if (!win) return; if (win.isMaximized()) win.unmaximize(); win.setContentSize(w, h); win.center(); };
  if (win.isFullScreen()) { win.once('leave-full-screen', () => setImmediate(apply)); win.setFullScreen(false); }
  else apply();
});
ipcMain.on('quit', e => { if (fromGame(e)) app.quit(); });
// the invite opens in the player's own browser; the address is fixed here, so the page cannot open anything else
ipcMain.on('discord', (e, copy) => { if (!fromGame(e)) return; if (copy === true) clipboard.writeText(DISCORD); else shell.openExternal(DISCORD); });

function createWindow() {
  const s = loadWindow();
  win = new BrowserWindow({
    x: s.x, y: s.y, width: s.w || 1280, height: s.h || 820, minWidth: 900, minHeight: 620, title: 'Farm2Table', show: false,
    backgroundColor: '#5a8f45', icon: path.join(gameDir, 'farm.ico'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, preload: path.join(__dirname, 'preload.js') }
  });
  if (s.max) win.maximize();
  if (s.full) win.setFullScreen(true);
  win.once('ready-to-show', () => win.show());
  win.on('close', saveWindow);
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    const action = url.startsWith(HOME) && ACTIONS[url.slice(HOME.length)];
    if (action || !url.startsWith(HOME)) e.preventDefault();
    if (action && needed) action();
  });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  start().catch(() => win?.loadURL(HOME + 'index.html'));
}

// ---- updates -------------------------------------------------------------
// Only the newest version can be played. The game loads after GitHub confirms this copy is current; an older copy gets
// the update screen instead. If GitHub cannot be reached (offline), the game is allowed to start.
// F2T_FEED, F2T_CHECK_MS and F2T_SETUP_ARGS are for tests, and only work with a feed on this computer.
const TEST_FEED = /^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.F2T_FEED || '') ? process.env.F2T_FEED : null;
const FEED = TEST_FEED || RELEASES + '/latest/download/latest.json';
const CHECK_EVERY = (TEST_FEED && Number(process.env.F2T_CHECK_MS)) || 30 * 60 * 1000;
const checksUpdates = !!TEST_FEED || (installed && !process.env.F2T_USERDATA);
let needed = null, updating = false;

const isNewer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2]; };
// the newer release, or null when this copy is current or there is no way to tell
async function newerRelease() {
  if (!checksUpdates) return null;
  try {
    const r = await net.fetch(FEED, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const m = JSON.parse((await r.text()).replace(/^\uFEFF/, ''));
    return /^\d+\.\d+\.\d+$/.test(m.version) && isNewer(m.version, app.getVersion()) ? m : null;
  } catch { return null; }
}

// fills in the update screen
function show(fields) {
  win?.webContents.executeJavaScript(`for (const [id, v] of Object.entries(${JSON.stringify(fields)})) {
    if (id === 'screen') document.body.dataset.screen = v;
    else if (id === 'bar') document.getElementById(id).style.width = v + '%';
    else document.getElementById(id).textContent = v;
  }`).catch(() => { });
}
async function block(m) {
  needed = m;
  if (win.webContents.getURL() !== HOME + 'update.html') await win.loadURL(HOME + 'update.html');   // leaving the game saves it
  show({ screen: 'needed', version: m.version, yours: app.getVersion(), notes: String(m.notes || '').slice(0, 400) });
}
async function start() {
  // the installer an earlier update downloaded is no longer needed (if it is still running, this fails and the next start gets it)
  if (checksUpdates) fs.rm(path.join(app.getPath('temp'), 'Farm2TableUpdate'), { recursive: true, force: true }, () => { });
  await win.loadURL(HOME + 'update.html');
  const m = await newerRelease();
  if (!win) return;
  if (m) await block(m); else await win.loadURL(HOME + 'index.html');
  setInterval(async () => {   // a release that comes out mid-game locks it too
    if (needed || !win) return;
    const later = await newerRelease();
    if (later && win && !needed) block(later);
  }, CHECK_EVERY);
}

// Downloads the new installer, checks it against the release's fingerprint, then hands over to it.
async function update() {
  if (updating || !needed) return;
  updating = true;
  const m = needed, stop = new AbortController();
  let idle = null;
  const alive = () => { clearTimeout(idle); idle = setTimeout(() => stop.abort(), 30000); };
  show({ screen: 'working', status: 'Downloading…', bar: 0 });
  try {
    const from = TEST_FEED ? new URL(TEST_FEED).origin + '/' : RELEASES + '/download/';
    if (!String(m.url).startsWith(from) || !/^[0-9a-f]{64}$/i.test(m.sha256)) throw new Error('The update details look wrong.');
    const dir = path.join(app.getPath('temp'), 'Farm2TableUpdate');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `Farm2TableSetup-${m.version}.exe`);
    alive();
    const r = await net.fetch(m.url, { cache: 'no-store', signal: stop.signal });
    if (!r.ok) throw new Error(`The download failed (error ${r.status}).`);
    const total = Number(r.headers.get('content-length')) || Number(m.size) || 0, hash = crypto.createHash('sha256');
    const out = await fs.promises.open(file, 'w');
    let got = 0, shown = -1;
    try {
      for await (const chunk of r.body) {
        alive();
        if ((got += chunk.length) > 600e6) throw new Error('The download is far bigger than it should be.');
        hash.update(chunk); await out.write(chunk);
        const pct = total ? Math.min(100, Math.floor(got / total * 100)) : 0;
        if (pct !== shown) { shown = pct; show({ bar: pct, status: `Downloading… ${pct}%` }); }
      }
    } finally { await out.close(); }
    clearTimeout(idle);
    if (hash.digest('hex') !== m.sha256.toLowerCase()) { fs.rmSync(file, { force: true }); throw new Error('The download did not match its fingerprint, so it was not run.'); }
    show({ bar: 100, status: 'Installing… the game reopens by itself.' });
    const extra = TEST_FEED && process.env.F2T_SETUP_ARGS ? process.env.F2T_SETUP_ARGS.split(' ') : [];
    const setup = spawn(file, ['/update', '/D=' + path.dirname(process.execPath), ...extra], { detached: true, stdio: 'ignore' });
    await new Promise((done, fail) => { setup.once('spawn', done); setup.once('error', fail); });
    setup.unref();
    app.quit();
  } catch (e) {
    clearTimeout(idle);
    updating = false;
    show({ screen: 'failed', error: stop.signal.aborted ? 'The download stalled. Check your internet connection.' : e.message });
  }
}
// the update screen's buttons are plain links to these addresses
const ACTIONS = { 'do-update': update, 'download-page': () => shell.openExternal(RELEASES + '/latest'), quit: () => app.quit() };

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
});
app.on('window-all-closed', () => app.quit());
