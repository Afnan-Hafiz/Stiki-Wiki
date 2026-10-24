// StickIt Ã¢â‚¬â€ Electron Main Process
// Database: sql.js (pure JS WASM SQLite Ã¢â‚¬â€ no native compilation required)

const { app, BrowserWindow, ipcMain, screen, Tray, Menu, globalShortcut, nativeImage, dialog, shell, Notification } = require('electron');
const path = require('path');
const fs = require('fs');

// uuid Ã¢â‚¬â€ inline minimal implementation to avoid ESM import issues
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const isDev = process.env.NODE_ENV === 'development';
const APP_URL = isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '../dist/index.html')}`;

// Load .env file into process.env if available
try {
  const envCandidates = [
    path.join(__dirname, '../.env'),
    path.join(process.cwd(), '.env'),
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          const eqIdx = trimmed.indexOf('=');
          if (eqIdx !== -1) {
            const k = trimmed.slice(0, eqIdx).trim();
            const v = trimmed.slice(eqIdx + 1).trim();
            if (!process.env[k]) process.env[k] = v;
          }
        }
      }
      break;
    }
  }
} catch (e) {
  console.warn('[Env] Could not load .env file:', e.message);
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ State Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
let mainWindow = null;
let tray = null;
/** @type {Map<string, BrowserWindow>} */
const noteWindows = new Map();

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ User data paths Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const USER_DATA = app.getPath('userData');
const DB_PATH = path.join(USER_DATA, 'sticki.db');

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Database (sql.js) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

  // Migrate columns if missing
  const extraCols = [
    `ALTER TABLE notes ADD COLUMN deleted_at TEXT`,
    `ALTER TABLE notes ADD COLUMN reminder_at TEXT`,
    `ALTER TABLE notes ADD COLUMN tags TEXT DEFAULT '[]'`,
    `ALTER TABLE notes ADD COLUMN font_family TEXT DEFAULT 'sans'`,
  ];
  for (const sql of extraCols) {
    try { db.run(sql); } catch (e) { /* column exists */ }
  }

  // Insert default settings
  const defaults = [
    ['theme', 'dark'],
    ['global_shortcut', 'CommandOrControl+Shift+N'],
    ['auto_start', 'false'],
    ['incoming_notes', 'friends_only'],
    ['user_id', 'local'],
    ['notifications_enabled', 'true'],
    ['default_color', '#FFF3A3'],
    ['default_font', 'sans'],
    ['neon_connection_string', 'postgresql://neondb_owner:npg_Kau0QSxmfDW6@ep-mute-truth-b8kfs2ie-pooler.c-14.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require'],
  ];
  for (const [k, v] of defaults) {
    db.run(`INSERT OR IGNORE INTO app_settings(key, value) VALUES ('${k}', '${v}')`);
  }

  // Purge any trash items older than 30 days
  purgeExpiredTrash();

  saveDB();
}

function getSetting(key) {
  const row = dbGet(`SELECT value FROM app_settings WHERE key = ?`, { 1: key });
  return row ? row.value : null;
}

function setSetting(key, value) {
  dbRun(`INSERT OR REPLACE INTO app_settings(key, value) VALUES ($key, $value)`, { $key: key, $value: String(value) });
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Note CRUD Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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
  const allowed = [
    'title', 'content', 'note_type', 'color', 'drawing_data',
    'attachments', 'is_archived', 'is_deleted', 'deleted_at',
    'reminder_at', 'tags', 'font_family', 'sync_status'
  ];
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
  dbRun(`UPDATE notes SET is_deleted = 1, deleted_at = datetime('now'), updated_at = datetime('now') WHERE id = $id`, { $id: id });
}

function restoreNote(id) {
  dbRun(`UPDATE notes SET is_deleted = 0, deleted_at = NULL, updated_at = datetime('now') WHERE id = $id`, { $id: id });
  return getNoteById(id);
}

function deleteNotePermanently(id) {
  dbRun(`DELETE FROM notes WHERE id = $id`, { $id: id });
  dbRun(`DELETE FROM note_placements WHERE note_id = $id`, { $id: id });
  dbRun(`DELETE FROM checklist_items WHERE note_id = $id`, { $id: id });
}

function emptyTrash() {
  const trashed = dbAll(`SELECT id FROM notes WHERE is_deleted = 1`);
  for (const n of trashed) {
    deleteNotePermanently(n.id);
  }
  return true;
}

function getTrashNotes() {
  const notes = dbAll(`SELECT * FROM notes WHERE is_deleted = 1 ORDER BY deleted_at DESC, updated_at DESC`);
  return notes.map((n) => {
    const placement = dbGet(`SELECT * FROM note_placements WHERE note_id = ?`, { 1: n.id });
    const items = dbAll(`SELECT * FROM checklist_items WHERE note_id = ? ORDER BY sort_order`, { 1: n.id });
    return { ...n, placement, checklist_items: items };
  });
}

function purgeExpiredTrash() {
  try {
    // 30-day automatic retention: delete anything deleted more than 30 days ago
    const expired = dbAll(`SELECT id FROM notes WHERE is_deleted = 1 AND deleted_at IS NOT NULL AND deleted_at < datetime('now', '-30 days')`);
    for (const row of expired) {
      deleteNotePermanently(row.id);
    }
    if (expired.length > 0) {
      console.log(`[Trash] Automatically purged ${expired.length} expired notes (older than 30 days)`);
      markDirty();
    }
  } catch (err) {
    console.error('[Trash] Purge error:', err);
  }
}

function archiveNote(id) {
  dbRun(`UPDATE notes SET is_archived = 1, updated_at = datetime('now') WHERE id = $id`, { $id: id });
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Checklist CRUD Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Note Window Management Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    backgroundColor: '#00000000',
    titleBarStyle: 'hidden',
    roundedCorners: true,
  });

  if (isDev) {
    win.loadURL(`http://localhost:5173/note.html?noteId=${encodeURIComponent(note.id)}`);
  } else {
    win.loadFile(path.join(__dirname, '../dist/note.html'), {
      query: { noteId: note.id },
    });
  }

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

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Multi-monitor recovery Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Tray Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
function getAppIcon() {
  const candidates = [
    path.join(__dirname, '../public/app-icon.png'),
    path.join(app.getAppPath(), 'public/app-icon.png'),
    path.join(process.resourcesPath || '', 'public/app-icon.png'),
    path.join(process.resourcesPath || '', 'app.asar/public/app-icon.png'),
  ];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) {
        return nativeImage.createFromPath(c);
      }
    } catch {}
  }
  return null;
}

function createTray() {
  try {
    const icon = getAppIcon();
    if (icon && !icon.isEmpty()) {
      tray = new Tray(icon.resize({ width: 16, height: 16 }));
      tray.setToolTip('Stiki-Wiki');
      updateTrayMenu();
      tray.on('double-click', toggleMainWindow);
      tray.on('click', toggleMainWindow);
    } else {
      console.warn('[Tray] Tray icon image not found, skipping tray creation');
    }
  } catch (err) {
    console.warn('[Tray] Could not create tray icon:', err.message);
  }
}

function updateTrayMenu() {
  if (!tray) return;
  const notesVisible = Array.from(noteWindows.values()).some((w) => !w.isDestroyed() && w.isVisible());
  const menu = Menu.buildFromTemplate([
    { label: 'Ã°Å¸â€œÂ New Note', accelerator: 'CommandOrControl+Shift+N', click: () => handleCreateNote() },
    { type: 'separator' },
    { label: notesVisible ? 'Ã°Å¸â„¢Ë† Hide All Notes' : 'Ã°Å¸â€˜Â Show All Notes', click: () => { notesVisible ? hideAllNotes() : showAllNotes(); updateTrayMenu(); } },
    { label: 'Ã°Å¸â€Â Find My Notes', click: () => recoverAllNotePositions() },
    { type: 'separator' },
    { label: 'Ã°Å¸â€“Â¥ Open Stiki-Wiki', click: () => showMainWindow() },
    { type: 'separator' },
    { label: 'Ã¢ÂÅ’ Quit Stiki-Wiki', click: () => { app.isQuiting = true; saveDB(); app.quit(); } },
  ]);
  tray.setContextMenu(menu);
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Main Window Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
// ─── Main Window ─────────────────────────────────────────────────────────────
function createMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    return mainWindow;
  }

  const icon = getAppIcon();
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    backgroundColor: '#0A0A0A',
    show: true,
    icon: icon || undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.loadURL(APP_URL);

  mainWindow.webContents.on('console-message', (_e, _level, msg, line, src) => {
    console.log(`[Renderer] ${msg} (${path.basename(src || '')}:${line})`);
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  // Safety fallback: if ready-to-show hasn't fired within 800ms, force show
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.focus();
    }
  }, 800);

  mainWindow.on('close', (e) => {
    const hasVisibleNotes = Array.from(noteWindows.values()).some((w) => !w.isDestroyed() && w.isVisible());
    if (!app.isQuiting && (tray || hasVisibleNotes)) {
      e.preventDefault();
      mainWindow.hide();
    } else {
      mainWindow = null;
      if (!hasVisibleNotes) {
        app.isQuiting = true;
        app.quit();
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) mainWindow.webContents.openDevTools({ mode: 'right' });
  return mainWindow;
}

function showMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    createMainWindow();
  }
}

function toggleMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    showMainWindow();
  }
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Note creation handler Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ IPC Handlers Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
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
  ipcMain.handle('notes:getTrash', () => getTrashNotes());
  ipcMain.handle('notes:restore', (_, id) => {
    const n = restoreNote(id);
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated');
    return n;
  });
  ipcMain.handle('notes:deletePermanently', (_, id) => {
    deleteNotePermanently(id);
    destroyNoteWindow(id);
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated');
    updateTrayMenu();
    return true;
  });
  ipcMain.handle('notes:emptyTrash', () => {
    emptyTrash();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated');
    updateTrayMenu();
    return true;
  });
  ipcMain.handle('notes:purgeExpired', () => {
    purgeExpiredTrash();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('notes:updated');
    return true;
  });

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
  ipcMain.on('window:show', () => {
    if (!_mainAppLaunched) launchMainApp();
    else showMainWindow();
  });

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
  setupAuthIPC();
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Global Shortcuts Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
function registerShortcuts() {
  const shortcut = getSetting('global_shortcut') || 'CommandOrControl+Shift+N';
  try { globalShortcut.register(shortcut, () => handleCreateNote()); }
  catch (err) { console.warn('[Shortcuts] Failed to register', shortcut, err.message); }
}

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ App lifecycle Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬



let _mainAppLaunched = false;
async function launchMainApp() {
  if (_mainAppLaunched) { showMainWindow(); return; }
  _mainAppLaunched = true;
  createMainWindow();
  createTray();
  registerShortcuts();

  const notes = getAllNotes();
  for (const note of notes) {
    if (note.placement && note.placement.is_visible !== 0 && !note.is_archived && !note.is_deleted) {
      createNoteWindow(note);
    }
  }

  screen.on('display-added', () => setTimeout(recoverAllNotePositions, 500));
  screen.on('display-removed', () => setTimeout(recoverAllNotePositions, 500));
  screen.on('display-metrics-changed', () => setTimeout(recoverAllNotePositions, 500));
}

console.log('[App] Starting up, checking lock...');
const gotTheLock = app.requestSingleInstanceLock();
console.log('[App] gotTheLock:', gotTheLock);

if (!gotTheLock) {
  console.log('[App] Did not get single instance lock, quitting.');
  app.quit();
} else {
  app.on('second-instance', () => {
    console.log('[App] second-instance triggered, showing main window');
    showMainWindow();
  });
}

app.whenReady().then(async () => {
  console.log('[App] whenReady reached');
  try {
    await initDB();
    console.log('[App] initDB completed');
    setupIPC();
    loadNeonModules();
    console.log('[App] setupIPC & Neon completed');
    await launchMainApp();
    console.log('[App] launchMainApp completed');
  } catch (err) {
    console.error('[App] Error in whenReady:', err);
  }

  app.on('activate', () => {
    showMainWindow();
  });
}).catch((err) => {
  console.error('[App] Fatal startup error:', err);
});

app.on('window-all-closed', () => {
  // Keep running in tray
});

app.on('before-quit', () => {
  app.isQuiting = true;
  globalShortcut.unregisterAll();
  saveDB();
});

// â”€â”€â”€ Neon Auth helpers (bcrypt + JWT in main process) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let _bcrypt = null;
let _jwt = null;
let _neonSql = null;

function loadNeonModules() {
  if (_neonSql) return;
  try {
    const { neon } = require('@neondatabase/serverless');
    const connStr = getSetting('neon_connection_string') || process.env.DATABASE_URL || process.env.VITE_NEON_CONNECTION_STRING || '';
    if (connStr) { _neonSql = neon(connStr); console.log('[Neon] Connected to cloud'); }
  } catch (e) { console.warn('[Neon] Module not available:', e.message); }
  try { _bcrypt = require('bcryptjs'); } catch {}
  try { _jwt = require('jsonwebtoken'); } catch {}
}

function getJwtSecret() {
  return getSetting('jwt_secret') || process.env.VITE_JWT_SECRET || 'sticki-dev-secret-change-in-settings';
}

function setupAuthIPC() {
  ipcMain.handle('auth:configure', (_, payload) => {
    if (payload.connectionString) setSetting('neon_connection_string', payload.connectionString);
    if (payload.jwtSecret) setSetting('jwt_secret', payload.jwtSecret);
    if (payload.googleClientId) setSetting('google_client_id', payload.googleClientId);
    if (payload.googleClientSecret) setSetting('google_client_secret', payload.googleClientSecret);
    _neonSql = null;
    loadNeonModules();
    return { success: true };
  });

  ipcMain.handle('auth:signUp', async (_, payload) => {
    loadNeonModules();
    if (!_bcrypt || !_jwt || !_neonSql) return { error: 'Neon not configured. Add connection string in Settings > Account.' };
    try {
      const hash = await _bcrypt.hash(payload.password, 12);
      const rows = await _neonSql`
        INSERT INTO public.users (email, username, password_hash, display_name)
        VALUES (${payload.email.toLowerCase().trim()}, ${payload.username.trim()}, ${hash}, ${payload.displayName || payload.username})
        RETURNING id, email, username, display_name, avatar_url, account_status, created_at
      `;
      const user = rows[0];
      const token = _jwt.sign({ sub: user.id, email: user.email, username: user.username }, getJwtSecret(), { expiresIn: '30d' });
      return { user, accessToken: token };
    } catch (err) {
      if (String(err.message).includes('unique')) return { error: 'Email or username already taken' };
      return { error: err.message };
    }
  });

  ipcMain.handle('auth:signIn', async (_, payload) => {
    loadNeonModules();
    if (!_bcrypt || !_jwt || !_neonSql) return { error: 'Neon not configured' };
    try {
      const rows = await _neonSql`
        SELECT id, email, username, display_name, avatar_url, account_status, password_hash, created_at
        FROM public.users WHERE email = ${payload.email.toLowerCase().trim()} AND account_status = 'active' LIMIT 1
      `;
      if (rows.length === 0) return { error: 'Invalid email or password' };
      const { password_hash, ...user } = rows[0];
      const ok = await _bcrypt.compare(payload.password, password_hash);
      if (!ok) return { error: 'Invalid email or password' };
      const token = _jwt.sign({ sub: user.id, email: user.email, username: user.username }, getJwtSecret(), { expiresIn: '30d' });
      return { user, accessToken: token };
    } catch (err) { return { error: err.message }; }
  });

  ipcMain.handle('auth:requestPasswordReset', async (_, email) => {
    loadNeonModules();
    if (!_neonSql) return { success: false, error: 'Database not configured' };
    try {
      const cleanEmail = String(email).trim().toLowerCase();
      const rows = await _neonSql`
        SELECT id, email, username FROM public.users
        WHERE email = ${cleanEmail} AND account_status = 'active' LIMIT 1
      `;
      if (rows.length > 0) {
        const crypto = require('crypto');
        const token = crypto.randomBytes(24).toString('hex');
        await _neonSql`
          UPDATE public.users
          SET reset_token = ${token},
              reset_token_expires_at = NOW() + INTERVAL '1 hour',
              updated_at = NOW()
          WHERE id = ${rows[0].id}
        `;
        console.log(`[Auth] Password reset token generated for ${cleanEmail}: ${token}`);
        return {
          success: true,
          message: 'If an account exists with that email, password reset instructions have been issued.',
          demoToken: token // Available for desktop testing convenience
        };
      }
      return {
        success: true,
        message: 'If an account exists with that email, password reset instructions have been issued.'
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('auth:resetPassword', async (_, payload) => {
    loadNeonModules();
    if (!_bcrypt || !_neonSql) return { success: false, error: 'Database not configured' };
    try {
      const { token, newPassword } = payload;
      if (!token || !newPassword || newPassword.length < 8) {
        return { success: false, error: 'Reset token is required and new password must be at least 8 characters' };
      }
      const rows = await _neonSql`
        SELECT id, email, username FROM public.users
        WHERE reset_token = ${token.trim()} AND reset_token_expires_at > NOW() AND account_status = 'active'
        LIMIT 1
      `;
      if (rows.length === 0) {
        return { success: false, error: 'Invalid or expired password reset token' };
      }
      const user = rows[0];
      const hash = await _bcrypt.hash(newPassword, 12);
      await _neonSql`
        UPDATE public.users
        SET password_hash = ${hash},
            reset_token = NULL,
            reset_token_expires_at = NULL,
            updated_at = NOW()
        WHERE id = ${user.id}
      `;
      return { success: true, message: 'Password has been updated! You can now sign in.' };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('auth:googleSignIn', async () => {
    loadNeonModules();
    const clientId = getSetting('google_client_id') || process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = getSetting('google_client_secret') || process.env.GOOGLE_CLIENT_SECRET || '';

    if (!clientId) {
      return {
        configured: false,
        instructions: 'Google OAuth Client ID is not configured. Configure GOOGLE_CLIENT_ID in .env or Settings > Account to enable native Google Sign-In.'
      };
    }

    return new Promise((resolve) => {
      const http = require('http');
      const url = require('url');
      const redirectPort = 42135;
      const redirectUri = `http://127.0.0.1:${redirectPort}/oauth2callback`;

      const timer = setTimeout(() => {
        if (server) try { server.close(); } catch {}
        resolve({ error: 'Google sign-in timed out. Please try again.' });
      }, 120000);

      const server = http.createServer(async (req, res) => {
        const parsed = url.parse(req.url, true);
        if (parsed.pathname === '/oauth2callback') {
          const code = parsed.query.code;
          const error = parsed.query.error;

          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(`
            <html>
              <body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;background:#1C1A2E;color:#fff;text-align:center;">
                <div>
                  <h2 style="color:#7C6AF7;">Authentication Successful</h2>
                  <p>You can close this tab and return to Stiki-Wiki.</p>
                </div>
              </body>
            </html>
          `);

          clearTimeout(timer);
          try { server.close(); } catch {}

          if (error || !code) {
            resolve({ error: error || 'Authentication canceled' });
            return;
          }

          try {
            const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: new URLSearchParams({
                code: String(code),
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
              }),
            });
            const tokenData = await tokenRes.json();
            if (!tokenData.access_token) {
              resolve({ error: tokenData.error_description || 'Failed to exchange authorization code' });
              return;
            }

            const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
              headers: { Authorization: `Bearer ${tokenData.access_token}` },
            });
            const googleProfile = await userRes.json();
            if (!googleProfile.email) {
              resolve({ error: 'Could not retrieve verified email from Google.' });
              return;
            }

            if (!_neonSql) {
              resolve({ error: 'Database not connected' });
              return;
            }

            const existing = await _neonSql`
              SELECT id, email, username, display_name, avatar_url, account_status, google_id, created_at
              FROM public.users
              WHERE email = ${googleProfile.email} OR google_id = ${googleProfile.id}
              LIMIT 1
            `;

            let user;
            if (existing.length > 0) {
              user = existing[0];
              if (!user.google_id) {
                await _neonSql`
                  UPDATE public.users
                  SET google_id = ${googleProfile.id},
                      avatar_url = COALESCE(avatar_url, ${googleProfile.picture || null}),
                      updated_at = NOW()
                  WHERE id = ${user.id}
                `;
              }
            } else {
              const baseUsername = (googleProfile.email.split('@')[0] || 'user').replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 20);
              const username = `${baseUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
              const dummyHash = await _bcrypt.hash(uuidv4(), 10);
              const rows = await _neonSql`
                INSERT INTO public.users (email, username, password_hash, display_name, avatar_url, google_id)
                VALUES (${googleProfile.email}, ${username}, ${dummyHash}, ${googleProfile.name || username}, ${googleProfile.picture || null}, ${googleProfile.id})
                RETURNING id, email, username, display_name, avatar_url, account_status, google_id, created_at
              `;
              user = rows[0];
            }

            const token = _jwt.sign({ sub: user.id, email: user.email, username: user.username }, getJwtSecret(), { expiresIn: '30d' });
            resolve({ user, accessToken: token });
          } catch (err) {
            resolve({ error: err.message });
          }
        }
      });

      server.listen(redirectPort, '127.0.0.1', () => {
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid%20email%20profile&access_type=offline&prompt=select_account`;
        shell.openExternal(authUrl);
      });

      server.on('error', (err) => {
        clearTimeout(timer);
        resolve({ error: `Could not start local OAuth listener: ${err.message}` });
      });
    });
  });

  ipcMain.handle('auth:deleteAccount', async (_, userId) => {
    loadNeonModules();
    try {
      if (_neonSql && userId && userId !== 'local') {
        await _neonSql`DELETE FROM public.users WHERE id = ${userId}`;
      }
      dbRun(`DELETE FROM notes WHERE owner_id = $id`, { $id: userId });
      dbRun(`DELETE FROM note_placements WHERE user_id = $id`, { $id: userId });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('auth:verify', (_, token) => {
    loadNeonModules();
    if (!_jwt) return { valid: false };
    try { return { valid: true, payload: _jwt.verify(token, getJwtSecret()) }; }
    catch { return { valid: false }; }
  });

  ipcMain.handle('sync:pushNote', async (_, note) => {
    loadNeonModules();
    if (!_neonSql) return { success: false };
    try {
      await _neonSql`
        INSERT INTO public.notes (id, owner_id, title, content, note_type, color, drawing_data, is_archived, is_deleted, deleted_at, reminder_at, tags, font_family, version)
        VALUES (${note.id}, ${note.owner_id}, ${note.title}, ${note.content}, ${note.note_type},
                ${note.color}, ${note.drawing_data ?? null}, ${!!note.is_archived}, ${!!note.is_deleted},
                ${note.deleted_at ? new Date(note.deleted_at).toISOString() : null},
                ${note.reminder_at ? new Date(note.reminder_at).toISOString() : null},
                ${typeof note.tags === 'string' ? note.tags : JSON.stringify(note.tags || [])},
                ${note.font_family || 'sans'},
                ${note.version})
        ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, content=EXCLUDED.content,
          note_type=EXCLUDED.note_type, color=EXCLUDED.color, drawing_data=EXCLUDED.drawing_data,
          is_archived=EXCLUDED.is_archived, is_deleted=EXCLUDED.is_deleted,
          deleted_at=EXCLUDED.deleted_at, reminder_at=EXCLUDED.reminder_at,
          tags=EXCLUDED.tags, font_family=EXCLUDED.font_family,
          version=EXCLUDED.version, updated_at=NOW()
        WHERE public.notes.version < EXCLUDED.version
      `;
      return { success: true };
    } catch (err) { return { success: false, error: err.message }; }
  });

  ipcMain.handle('sync:pullNotes', async (_, payload) => {
    loadNeonModules();
    if (!_neonSql) return { success: false, notes: [] };
    try {
      const rows = await _neonSql`
        SELECT n.* FROM public.notes n
        LEFT JOIN public.note_shares ns ON ns.note_id=n.id AND ns.recipient_id=${payload.userId} AND ns.approval_status='approved'
        WHERE (n.owner_id=${payload.userId} OR ns.note_id IS NOT NULL) AND n.updated_at > ${payload.since}::timestamptz
        ORDER BY n.updated_at DESC
      `;
      return { success: true, notes: rows };
    } catch (err) { return { success: false, notes: [], error: err.message }; }
  });

  ipcMain.handle('sync:pollIncoming', async (_, userId) => {
    loadNeonModules();
    if (!_neonSql) return [];
    try {
      return await _neonSql`
        SELECT ns.id AS share_id, ns.permission, ns.created_at,
               n.id AS note_id, n.title, n.content, n.note_type, n.color,
               u.username AS sender_username, u.display_name AS sender_display_name
        FROM public.note_shares ns
        JOIN public.notes n ON n.id=ns.note_id JOIN public.users u ON u.id=ns.sender_id
        WHERE ns.recipient_id=${userId} AND ns.delivery_status='pending' AND ns.approval_status='pending'
        ORDER BY ns.created_at DESC
      `;
    } catch { return []; }
  });

  ipcMain.handle('friends:search', async (_, payload) => {
    loadNeonModules();
    if (!_neonSql) return [];
    try {
      return await _neonSql`
        SELECT id, username, display_name, avatar_url FROM public.users
        WHERE LOWER(username) LIKE ${payload.query.toLowerCase() + '%'}
          AND id != ${payload.excludeUserId} AND account_status='active'
        LIMIT 20
      `;
    } catch { return []; }
  });

  ipcMain.handle('friends:getAll', async (_, userId) => {
    loadNeonModules();
    if (!_neonSql) return [];
    try {
      return await _neonSql`
        SELECT u.id, u.username, u.display_name, u.avatar_url, f.status, f.id AS friendship_id
        FROM public.friendships f
        JOIN public.users u ON u.id=CASE WHEN f.requester_id=${userId} THEN f.recipient_id ELSE f.requester_id END
        WHERE (f.requester_id=${userId} OR f.recipient_id=${userId}) AND f.status='accepted'
        ORDER BY u.display_name
      `;
    } catch { return []; }
  });

  ipcMain.handle('friends:getPending', async (_, userId) => {
    loadNeonModules();
    if (!_neonSql) return [];
    try {
      return await _neonSql`
        SELECT f.id, f.status, f.created_at, u.id AS user_id, u.username, u.display_name, u.avatar_url
        FROM public.friendships f JOIN public.users u ON u.id=f.requester_id
        WHERE f.recipient_id=${userId} AND f.status='pending' ORDER BY f.created_at DESC
      `;
    } catch { return []; }
  });

  ipcMain.handle('friends:sendRequest', async (_, payload) => {
    loadNeonModules();
    if (!_neonSql) return { error: 'Neon not configured' };
    try {
      const blocked = await _neonSql`SELECT 1 FROM public.blocked_users WHERE blocker_id=${payload.recipientId} AND blocked_id=${payload.requesterId} LIMIT 1`;
      if (blocked.length > 0) return { error: 'Cannot send request' };
      await _neonSql`INSERT INTO public.friendships (requester_id, recipient_id) VALUES (${payload.requesterId}, ${payload.recipientId}) ON CONFLICT DO NOTHING`;
      return { success: true };
    } catch (err) { return { error: err.message }; }
  });

  ipcMain.handle('friends:respond', async (_, payload) => {
    loadNeonModules();
    if (!_neonSql) return { error: 'Neon not configured' };
    try {
      await _neonSql`UPDATE public.friendships SET status=${payload.accept ? 'accepted' : 'declined'}, updated_at=NOW() WHERE id=${payload.friendshipId} AND recipient_id=${payload.userId}`;
      return { success: true };
    } catch (err) { return { error: err.message }; }
  });

  ipcMain.handle('notes:share', async (_, payload) => {
    loadNeonModules();
    if (!_neonSql) return { error: 'Neon not configured' };
    try {
      await _neonSql`
        INSERT INTO public.note_shares (note_id, sender_id, recipient_id, permission, delivery_status, approval_status)
        VALUES (${payload.noteId}, ${payload.senderId}, ${payload.recipientId}, ${payload.permission || 'view'}, 'delivered', 'pending')
        ON CONFLICT DO NOTHING
      `;
      await _neonSql`
        INSERT INTO public.notifications (user_id, type, related_entity_id, payload)
        VALUES (${payload.recipientId}, 'note_shared', ${payload.noteId}, ${JSON.stringify({ sender_id: payload.senderId })}::jsonb)
      `;
      return { success: true };
    } catch (err) { return { error: err.message }; }
  });
}

