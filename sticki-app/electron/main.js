// StickIt — Electron Main Process
// Database: sql.js (pure JS WASM SQLite — no native compilation required)

const { app, BrowserWindow, ipcMain, screen, Tray, Menu, globalShortcut, nativeImage, dialog, shell, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

// uuid — inline minimal implementation to avoid ESM import issues
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const isDev = process.env.NODE_ENV === 'development';
const APP_URL = isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '../dist/index.html')}`;

// ─── State ───────────────────────────────────────────────────────────────────
let mainWindow = null;
let tray = null;
/** @type {Map<string, BrowserWindow>} */
const noteWindows = new Map();

// ─── User data paths ─────────────────────────────────────────────────────────
const USER_DATA = app.getPath('userData');
const DB_PATH = path.join(USER_DATA, 'sticki.db');

// ─── Database (sql.js) ───────────────────────────────────────────────────────
let db = null;
let SQL = null;

async function initDB() {
  try {
    // sql.js WASM file location
    const sqlWasmPath = path.join(__dirname, '../node_modules/sql.js/dist/sql-wasm.wasm');
    
    SQL = await require('sql.js')({
      locateFile: (file) => {
        // Try multiple locations for the WASM file
        const candidates = [
          path.join(__dirname, '../node_modules/sql.js/dist', file),
          path.join(app.getAppPath(), 'node_modules/sql.js/dist', file),
        ];
        for (const p of candidates) {
          if (fs.existsSync(p)) return p;
        }
        return file;
      },
    });

    let dbData = null;
    if (fs.existsSync(DB_PATH)) {
      try {
        dbData = fs.readFileSync(DB_PATH);
      } catch (e) {
        console.warn('[DB] Could not read existing DB, starting fresh:', e.message);
      }
    }

    db = new SQL.Database(dbData ? dbData : undefined);
    runMigrations();
    console.log('[DB] Initialized at', DB_PATH);
  } catch (err) {
    console.error('[DB] Failed to initialize:', err);
    // Fallback: continue without DB (graceful degradation)
  }
}

function saveDB() {
  if (!db) return;
  try {
    const data = db.export();
    const buf = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buf);
  } catch (err) {
    console.error('[DB] Failed to save:', err);
  }
}

// Auto-save DB every 5 seconds if there have been writes
let dbDirty = false;
function markDirty() { dbDirty = true; }

setInterval(() => {
  if (dbDirty) {
    saveDB();
    dbDirty = false;
  }
}, 5000);

function dbRun(sql, params = {}) {
  if (!db) return;
  db.run(sql, params);
  markDirty();
}

function dbGet(sql, params = {}) {
  if (!db) return null;
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function dbAll(sql, params = {}) {
  if (!db) return [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function runMigrations() {
  db.run(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT DEFAULT '',
      content TEXT DEFAULT '',
      note_type TEXT DEFAULT 'text',
      color TEXT DEFAULT '#FFF3A3',
      owner_id TEXT DEFAULT 'local',
      remote_id TEXT,
      is_private INTEGER DEFAULT 1,
      is_archived INTEGER DEFAULT 0,
      is_deleted INTEGER DEFAULT 0,
      drawing_data TEXT,
      attachments TEXT DEFAULT '[]',
      version INTEGER DEFAULT 1,
      sync_status TEXT DEFAULT 'local',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY,
      note_id TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      is_completed INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      due_at TEXT,
      assigned_user_id TEXT,
      version INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS note_placements (
      id TEXT PRIMARY KEY,
      note_id TEXT NOT NULL,
      user_id TEXT DEFAULT 'local',
      display_id TEXT,
      x INTEGER DEFAULT 100,
      y INTEGER DEFAULT 100,
      width INTEGER DEFAULT 300,
      height INTEGER DEFAULT 250,
      rotation REAL DEFAULT 0,
      is_visible INTEGER DEFAULT 1,
      is_pinned INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at);
    CREATE INDEX IF NOT EXISTS idx_checklist_note ON checklist_items(note_id);
    CREATE INDEX IF NOT EXISTS idx_placements_note ON note_placements(note_id);
  `);

  // Insert default settings
  const defaults = [
    ['theme', 'dark'],
    ['global_shortcut', 'CommandOrControl+Shift+N'],
    ['auto_start', 'false'],
    ['incoming_notes', 'friends_only'],
    ['user_id', 'local'],
    ['notifications_enabled', 'true'],
  ];
  for (const [k, v] of defaults) {
    db.run(`INSERT OR IGNORE INTO app_settings(key, value) VALUES ('${k}', '${v}')`);
  }
  saveDB();
}

function getSetting(key) {
  const row = dbGet(`SELECT value FROM app_settings WHERE key = ?`, { 1: key });
  return row ? row.value : null;
}

function setSetting(key, value) {
  dbRun(`INSERT OR REPLACE INTO app_settings(key, value) VALUES ($key, $value)`, { $key: key, $value: String(value) });
}

// ─── Note CRUD ────────────────────────────────────────────────────────────────
function createNote(data = {}) {
  const id = data.id || uuidv4();
  const primaryDisplay = screen.getPrimaryDisplay();
  const { bounds } = primaryDisplay;

  dbRun(`INSERT OR IGNORE INTO notes (id, title, content, note_type, color, owner_id, drawing_data, attachments)
         VALUES ($id, $title, $content, $note_type, $color, $owner_id, $drawing_data, $attachments)`, {
    $id: id,
    $title: data.title || '',
    $content: data.content || '',
    $note_type: data.note_type || 'text',
    $color: data.color || '#FFF3A3',
    $owner_id: data.owner_id || getSetting('user_id') || 'local',
    $drawing_data: data.drawing_data || null,
    $attachments: JSON.stringify(data.attachments || []),
  });

  const placementId = uuidv4();
  const x = data.x !== undefined ? data.x : Math.floor(bounds.x + 80 + Math.random() * 200);
  const y = data.y !== undefined ? data.y : Math.floor(bounds.y + 80 + Math.random() * 200);

  dbRun(`INSERT OR IGNORE INTO note_placements (id, note_id, x, y, width, height, is_visible, is_pinned)
         VALUES ($id, $note_id, $x, $y, $w, $h, 1, 0)`, {
    $id: placementId,
    $note_id: id,
    $x: x,
    $y: y,
    $w: data.width || 300,
    $h: data.height || 250,
  });

  return getNoteById(id);
}

function getNoteById(id) {
  const note = dbGet(`SELECT * FROM notes WHERE id = ? AND is_deleted = 0`, { 1: id });
  if (!note) return null;
  const placement = dbGet(`SELECT * FROM note_placements WHERE note_id = ?`, { 1: id });
  const items = dbAll(`SELECT * FROM checklist_items WHERE note_id = ? ORDER BY sort_order`, { 1: id });
  return { ...note, placement, checklist_items: items };
}

function getAllNotes() {
  const notes = dbAll(`SELECT * FROM notes WHERE is_deleted = 0 ORDER BY updated_at DESC`);
  return notes.map((n) => {
    const placement = dbGet(`SELECT * FROM note_placements WHERE note_id = ?`, { 1: n.id });
    const items = dbAll(`SELECT * FROM checklist_items WHERE note_id = ? ORDER BY sort_order`, { 1: n.id });
    return { ...n, placement, checklist_items: items };
  });
}

function updateNote(id, data) {
  if (!data || typeof data !== 'object') return getNoteById(id);
  const allowed = ['title', 'content', 'note_type', 'color', 'drawing_data', 'attachments', 'is_archived', 'sync_status'];
  const updates = Object.entries(data).filter(([k]) => allowed.includes(k));
  if (updates.length === 0) return getNoteById(id);

  for (const [key, val] of updates) {
    dbRun(`UPDATE notes SET ${key} = $val, updated_at = datetime('now'), version = version + 1 WHERE id = $id`, {
      $val: val,
      $id: id,
    });
  }
  return getNoteById(id);
}

function updatePlacement(noteId, data) {
  const allowed = ['x', 'y', 'width', 'height', 'is_visible', 'is_pinned', 'rotation'];
  const updates = Object.entries(data).filter(([k]) => allowed.includes(k));
  for (const [key, val] of updates) {
    dbRun(`UPDATE note_placements SET ${key} = $val, updated_at = datetime('now') WHERE note_id = $id`, {
      $val: val,
      $id: noteId,
    });
  }
}

function deleteNote(id) {
  dbRun(`UPDATE notes SET is_deleted = 1, updated_at = datetime('now') WHERE id = $id`, { $id: id });
}

function archiveNote(id) {
  dbRun(`UPDATE notes SET is_archived = 1, updated_at = datetime('now') WHERE id = $id`, { $id: id });
}

// ─── Checklist CRUD ──────────────────────────────────────────────────────────
function addChecklistItem(noteId, text) {
  const id = uuidv4();
  const maxRow = dbGet(`SELECT MAX(sort_order) as m FROM checklist_items WHERE note_id = ?`, { 1: noteId });
  const order = (maxRow && maxRow.m !== null ? Number(maxRow.m) : -1) + 1;
  dbRun(`INSERT INTO checklist_items (id, note_id, text, sort_order) VALUES ($id, $note_id, $text, $order)`, {
    $id: id, $note_id: noteId, $text: text, $order: order,
  });
  dbRun(`UPDATE notes SET updated_at = datetime('now'), version = version + 1 WHERE id = $id`, { $id: noteId });
  return { id, note_id: noteId, text, is_completed: 0, sort_order: order, version: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
}

function updateChecklistItem(id, data) {
  const allowed = ['text', 'is_completed', 'sort_order', 'due_at', 'assigned_user_id'];
  const updates = Object.entries(data).filter(([k]) => allowed.includes(k));
  for (const [key, val] of updates) {
    dbRun(`UPDATE checklist_items SET ${key} = $val, updated_at = datetime('now') WHERE id = $id`, {
      $val: val, $id: id,
    });
  }
}

function deleteChecklistItem(id) {
  dbRun(`DELETE FROM checklist_items WHERE id = $id`, { $id: id });
}

// ─── Note Window Management ───────────────────────────────────────────────────
function createNoteWindow(note) {
  if (!note) return null;
  const placement = note.placement || {};

  if (noteWindows.has(note.id)) {
    const existing = noteWindows.get(note.id);
    if (!existing.isDestroyed()) { existing.show(); existing.focus(); return existing; }
  }

  const win = new BrowserWindow({
    x: Number(placement.x) || 100,
    y: Number(placement.y) || 100,
    width: Number(placement.width) || 300,
    height: Number(placement.height) || 250,
    minWidth: 180,
    minHeight: 150,
    frame: false,
    transparent: true,
    hasShadow: true,
    alwaysOnTop: placement.is_pinned === 1,
    skipTaskbar: true,
    resizable: true,
    movable: true,
    show: placement.is_visible !== 0,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#00000000',
    titleBarStyle: 'hidden',
    roundedCorners: true,
  });

  const url = isDev
    ? `http://localhost:5173/note.html?noteId=${note.id}`
    : `file://${path.join(__dirname, '../dist/note.html')}?noteId=${note.id}`;

  win.loadURL(url);

  if (isDev && process.env.DEVTOOLS_NOTES) {
    win.webContents.openDevTools({ mode: 'detach' });
  }

  noteWindows.set(note.id, win);

  win.on('moved', () => {
    if (win.isDestroyed()) return;
    const [x, y] = win.getPosition();
    updatePlacement(note.id, { x, y });
  });

  win.on('resized', () => {
    if (win.isDestroyed()) return;
    const [width, height] = win.getSize();
    updatePlacement(note.id, { width, height });
    win.webContents.send('note:resized', { width, height });
  });

  win.on('close', (e) => {
    e.preventDefault();
    win.hide();
    updatePlacement(note.id, { is_visible: 0 });
  });

  win.on('closed', () => { noteWindows.delete(note.id); });
  return win;
}

function destroyNoteWindow(noteId) {
  const win = noteWindows.get(noteId);
  if (win && !win.isDestroyed()) { win.removeAllListeners('close'); win.destroy(); }
  noteWindows.delete(noteId);
}

function showAllNotes() {
  for (const [id, win] of noteWindows) {
    if (!win.isDestroyed()) { win.show(); updatePlacement(id, { is_visible: 1 }); }
  }
}

function hideAllNotes() {
  for (const [id, win] of noteWindows) {
    if (!win.isDestroyed()) { win.hide(); updatePlacement(id, { is_visible: 0 }); }
  }
}

// ─── Multi-monitor recovery ───────────────────────────────────────────────────
function recoverNotePosition(noteId) {
  const win = noteWindows.get(noteId);
  if (!win || win.isDestroyed()) return;
  const displays = screen.getAllDisplays();
  const [x, y] = win.getPosition();
  const [w, h] = win.getSize();
  const isVisible = displays.some((d) => {
    const b = d.bounds;
    return x < b.x + b.width && x + w > b.x && y < b.y + b.height && y + h > b.y;
  });
  if (!isVisible) {
    const primary = screen.getPrimaryDisplay().bounds;
    const nx = primary.x + 100, ny = primary.y + 100;
    win.setPosition(nx, ny);
    updatePlacement(noteId, { x: nx, y: ny });
  }
}

function recoverAllNotePositions() {
  for (const [id] of noteWindows) recoverNotePosition(id);
}

// ─── Tray ─────────────────────────────────────────────────────────────────────
function createTray() {
  // Create a simple 16x16 yellow icon programmatically (no file needed)
  const icon = nativeImage.createEmpty();
  try {
    const iconPath = path.join(__dirname, '../public/tray-icon.png');
    if (fs.existsSync(iconPath)) {
      tray = new Tray(nativeImage.createFromPath(iconPath));
    } else {
      // Fallback: use a tiny 1x1 transparent image
      tray = new Tray(nativeImage.createEmpty());
    }
  } catch {
    try { tray = new Tray(nativeImage.createEmpty()); } catch {}
  }
  if (!tray) return;
  tray.setToolTip('StickIt');
  updateTrayMenu();
  tray.on('double-click', toggleMainWindow);
}

function updateTrayMenu() {
  if (!tray) return;
  const notesVisible = Array.from(noteWindows.values()).some((w) => !w.isDestroyed() && w.isVisible());
  const menu = Menu.buildFromTemplate([
    { label: '📝 New Note', accelerator: 'CommandOrControl+Shift+N', click: () => handleCreateNote() },
    { type: 'separator' },
    { label: notesVisible ? '🙈 Hide All Notes' : '👁 Show All Notes', click: () => { notesVisible ? hideAllNotes() : showAllNotes(); updateTrayMenu(); } },
    { label: '🔍 Find My Notes', click: () => recoverAllNotePositions() },
    { type: 'separator' },
    { label: '🖥 Open StickIt', click: () => showMainWindow() },
    { type: 'separator' },
    { label: '❌ Quit StickIt', click: () => { app.isQuiting = true; saveDB(); app.quit(); } },
  ]);
  tray.setContextMenu(menu);
}

// ─── Main Window ──────────────────────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200, height: 800, minWidth: 900, minHeight: 600,
    frame: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    backgroundColor: '#1C1A2E',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.loadURL(APP_URL);

  mainWindow.on('ready-to-show', () => { mainWindow.show(); mainWindow.focus(); });
  mainWindow.on('close', (e) => { if (!app.isQuiting) { e.preventDefault(); mainWindow.hide(); } });
  mainWindow.on('closed', () => { mainWindow = null; });

  if (isDev) mainWindow.webContents.openDevTools({ mode: 'right' });
}

function showMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) { mainWindow.show(); mainWindow.focus(); }
  else createMainWindow();
}

function toggleMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) mainWindow.hide();
  else showMainWindow();
}

// ─── Note creation handler ────────────────────────────────────────────────────
function handleCreateNote(data = {}) {
  const note = createNote(data);
  if (!note) return null;
  const win = createNoteWindow(note);
  win?.show();
  win?.focus();
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated');
  updateTrayMenu();
  return note;
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────
function setupIPC() {
  ipcMain.handle('notes:getAll', () => getAllNotes());
  ipcMain.handle('notes:getById', (_, id) => getNoteById(id));
  ipcMain.handle('notes:create', (_, data) => handleCreateNote(data));
  ipcMain.handle('notes:update', (_, id, data) => { const n = updateNote(id, data); if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated'); return n; });
  ipcMain.handle('notes:delete', (_, id) => { deleteNote(id); destroyNoteWindow(id); if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated'); updateTrayMenu(); return true; });
  ipcMain.handle('notes:archive', (_, id) => { archiveNote(id); destroyNoteWindow(id); if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated'); return true; });
  ipcMain.handle('notes:duplicate', (_, id) => {
    const original = getNoteById(id);
    if (!original) return null;
    return handleCreateNote({ title: original.title ? original.title + ' (copy)' : '', content: original.content, note_type: original.note_type, color: original.color, drawing_data: original.drawing_data });
  });
  ipcMain.handle('notes:search', (_, query) => {
    if (!query) return getAllNotes();
    const q = `%${query}%`;
    const notes = dbAll(`SELECT DISTINCT n.* FROM notes n LEFT JOIN checklist_items c ON c.note_id = n.id WHERE n.is_deleted = 0 AND (n.title LIKE ? OR n.content LIKE ? OR c.text LIKE ?) ORDER BY n.updated_at DESC`, { 1: q, 2: q, 3: q });
    return notes.map((n) => {
      const placement = dbGet(`SELECT * FROM note_placements WHERE note_id = ?`, { 1: n.id });
      const items = dbAll(`SELECT * FROM checklist_items WHERE note_id = ? ORDER BY sort_order`, { 1: n.id });
      return { ...n, placement, checklist_items: items };
    });
  });
  ipcMain.handle('notes:showAll', () => { showAllNotes(); updateTrayMenu(); return true; });
  ipcMain.handle('notes:hideAll', () => { hideAllNotes(); updateTrayMenu(); return true; });
  ipcMain.handle('notes:recoverPositions', () => { recoverAllNotePositions(); return true; });

  ipcMain.handle('checklist:add', (_, noteId, text) => addChecklistItem(noteId, text));
  ipcMain.handle('checklist:update', (_, id, data) => { updateChecklistItem(id, data); return true; });
  ipcMain.handle('checklist:delete', (_, id) => { deleteChecklistItem(id); return true; });

  ipcMain.handle('placement:update', (_, noteId, data) => { updatePlacement(noteId, data); return true; });

  ipcMain.handle('note:show', (_, noteId) => { const note = getNoteById(noteId); if (!note) return false; const win = noteWindows.get(noteId); if (win && !win.isDestroyed()) { win.show(); win.focus(); updatePlacement(noteId, { is_visible: 1 }); return true; } createNoteWindow(note); return true; });
  ipcMain.handle('note:hide', (_, noteId) => { const win = noteWindows.get(noteId); if (win && !win.isDestroyed()) { win.hide(); updatePlacement(noteId, { is_visible: 0 }); } return true; });
  ipcMain.handle('note:focus', (_, noteId) => { const win = noteWindows.get(noteId); if (win && !win.isDestroyed()) { win.show(); win.focus(); } return true; });
  ipcMain.handle('note:pin', (_, noteId, pinned) => { const win = noteWindows.get(noteId); if (win && !win.isDestroyed()) win.setAlwaysOnTop(pinned); updatePlacement(noteId, { is_pinned: pinned ? 1 : 0 }); return true; });
  ipcMain.handle('note:setColor', (_, noteId, color) => { updateNote(noteId, { color }); const win = noteWindows.get(noteId); if (win && !win.isDestroyed()) win.webContents.send('note:colorChanged', color); return true; });

  ipcMain.on('window:minimize', () => mainWindow?.minimize());
  ipcMain.on('window:maximize', () => { if (mainWindow?.isMaximized()) mainWindow.unmaximize(); else mainWindow?.maximize(); });
  ipcMain.on('window:close', () => mainWindow?.hide());
  ipcMain.on('window:show', () => showMainWindow());

  ipcMain.on('noteWindow:close', (e) => { BrowserWindow.fromWebContents(e.sender)?.hide(); });
  ipcMain.on('noteWindow:minimize', (e) => { BrowserWindow.fromWebContents(e.sender)?.minimize(); });

  ipcMain.handle('settings:get', (_, key) => getSetting(key));
  ipcMain.handle('settings:set', (_, key, value) => { setSetting(key, value); return true; });
  ipcMain.handle('settings:getAll', () => {
    const rows = dbAll(`SELECT key, value FROM app_settings`);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  });

  ipcMain.handle('system:getDisplays', () => screen.getAllDisplays().map((d) => ({ id: d.id, bounds: d.bounds, workArea: d.workArea, scaleFactor: d.scaleFactor, isPrimary: d.id === screen.getPrimaryDisplay().id })));
  ipcMain.handle('system:getPrimaryDisplay', () => { const d = screen.getPrimaryDisplay(); return { id: d.id, bounds: d.bounds, workArea: d.workArea, scaleFactor: d.scaleFactor }; });

  ipcMain.handle('file:openDialog', async (_, options) => dialog.showOpenDialog(mainWindow, options));
  ipcMain.handle('file:read', (_, filePath) => {
    try {
      const ext = path.extname(filePath).toLowerCase();
      const mimes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
      const data = fs.readFileSync(filePath).toString('base64');
      return { success: true, data, mime: mimes[ext] || 'application/octet-stream' };
    } catch (err) { return { success: false, error: err.message }; }
  });

  ipcMain.on('shell:openExternal', (_, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
  ipcMain.handle('notification:show', (_, title, body) => { if (Notification.isSupported()) new Notification({ title, body }).show(); return true; });
}

// ─── Global Shortcuts ─────────────────────────────────────────────────────────
function registerShortcuts() {
  const shortcut = getSetting('global_shortcut') || 'CommandOrControl+Shift+N';
  try { globalShortcut.register(shortcut, () => handleCreateNote()); }
  catch (err) { console.warn('[Shortcuts] Failed to register', shortcut, err.message); }
}

// ─── App lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  // Handle squirrel startup events (Windows)
  try { if (require('electron-squirrel-startup')) { app.quit(); return; } } catch {}

  await initDB();
  setupIPC();
  createMainWindow();
  createTray();
  registerShortcuts();

  // Restore visible notes
  const notes = getAllNotes();
  for (const note of notes) {
    if (note.placement && note.placement.is_visible !== 0 && !note.is_archived && !note.is_deleted) {
      createNoteWindow(note);
    }
  }

  screen.on('display-added', () => setTimeout(recoverAllNotePositions, 500));
  screen.on('display-removed', () => setTimeout(recoverAllNotePositions, 500));
  screen.on('display-metrics-changed', () => setTimeout(recoverAllNotePositions, 500));

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else showMainWindow();
  });
}).catch((err) => { console.error('[App] Fatal startup error:', err); app.quit(); });

app.on('window-all-closed', () => {
  // Keep running in tray
});

app.on('before-quit', () => {
  app.isQuiting = true;
  globalShortcut.unregisterAll();
  saveDB();
});
