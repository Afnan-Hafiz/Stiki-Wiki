# StickIt 📝

> **Desktop Collaborative Sticky Notes** — Place notes directly on your desktop, share them with friends and teams, and keep your thoughts organized.

## What is StickIt?

StickIt is a desktop-first sticky notes application. Notes appear as real frameless windows directly over your desktop wallpaper — just like physical sticky notes on a real desk. You can share notes with friends and teammates, who receive them on their own desktops.

---

## Architecture

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Electron 34 |
| UI Framework | React 18 + TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS v3 |
| State Management | Zustand |
| Local Database | sql.js (pure JS WASM SQLite — no native compilation) |
| Cloud Backend | **NeonDB** (serverless PostgreSQL — free tier, never pauses) |
| Auth | bcrypt + JWT (runs in Electron main process) |
| DB Client | `@neondatabase/serverless` (HTTP driver, no native deps) |
| Animations | Framer Motion |
| Icons | Lucide React |
| Testing | Vitest + jsdom |

### Why Neon over Supabase?

Neon's free tier **never pauses** your database. Supabase pauses inactive projects after 7 days on the free plan. For a desktop app that may only sync occasionally, Neon is the right choice.

### Why Electron over Tauri?

Rust/Cargo are not required. Electron delivers native frameless windows, system tray, multi-monitor, IPC, and global shortcuts using only Node.js.

### Why sql.js over better-sqlite3?

`better-sqlite3` requires native compilation with Visual Studio C++ build tools. `sql.js` is a pure JavaScript/WASM port of SQLite — identical SQL API, zero compilation.

---

## Prerequisites

- Node.js 18+ (v24 confirmed working)
- npm 9+
- A [Neon](https://neon.tech) account (optional — local-only mode works without it)

**NOT required:**
- Rust / Cargo
- Visual Studio C++ Build Tools
- Python (for native compilation)

---

## Installation & Setup

```bash
# 1. Enter the project directory
cd sticki-app

# 2. Install dependencies (pure JS, no native compilation)
npm install --legacy-peer-deps

# 3. Copy environment template (optional — only needed for cloud sync)
cp .env.example .env
```

---

## Development

```bash
# Start both Vite dev server + Electron simultaneously
npm run dev

# Start only the Vite server (for UI development in browser)
npm run dev:vite

# Start only Electron (assumes Vite is running on :5173)
npm run dev:electron
```

The app opens:
- Main application window (full UI)
- Any existing sticky notes as individual frameless windows
- System tray icon with quick access menu

---

## Running Tests

```bash
# Run all unit tests
npm test

# Watch mode
npm run test:watch
```

---

## Building for Production

```bash
# Build the React app
npm run build

# Package for your current platform
npm run build:electron
```

Packaged installers appear in `release/{version}/`.

---

## Cloud Backend Setup (NeonDB)

The app works fully offline without a backend. To enable sync and sharing between devices/users:

### 1. Create a free Neon project

Go to [console.neon.tech](https://console.neon.tech) → New Project.

**The schema is already applied** to the project configured in `.env`. If setting up a fresh project, run the migration:

```bash
psql "your-connection-string" -f neon/migration.sql
```

Or paste the contents of [`neon/migration.sql`](./neon/migration.sql) into the Neon SQL Editor.

### 2. Get your connection string

In Neon Console → your project → **Connection Details** → copy the **pooled connection string**.

It looks like:
```
postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
```

### 3. Configure in the app

Open StickIt → Settings → Account → **⚙ Neon Setup** → paste your connection string → Save.

Then sign up or sign in. That's it — notes will sync automatically.

> **Security**: The connection string is stored in the local app settings database (`sticki.db`). It never leaves your device except to connect directly to your Neon database. Auth runs in the privileged Electron main process using bcrypt and JWT — the renderer never sees raw credentials.

---

## Key Features

### Phase 1 ✅ (Implemented)
- [x] Desktop application with Electron
- [x] Frameless sticky note windows on the desktop
- [x] Create, edit, move, resize, hide, show notes
- [x] Text editing with auto-save
- [x] Checklist / to-do mode with completion tracking
- [x] Freehand drawing canvas (pen, eraser, colors, undo/redo)
- [x] Image paste from clipboard
- [x] 8 preset note colors
- [x] Pin notes always-on-top
- [x] System tray integration
- [x] Global keyboard shortcut (Ctrl+Shift+N)
- [x] Persistent local database (sql.js / SQLite)
- [x] Multiple monitor support with recovery
- [x] Archive and delete notes
- [x] Note duplication
- [x] Search across notes and checklist items
- [x] Tasks view aggregating checklist items across notes
- [x] "Find my notes" / position recovery

### Phase 2 🔧 (Structure ready, wire up with Neon credentials)
- [ ] User authentication (sign up / sign in via Neon + bcrypt + JWT)
- [ ] Friend requests and management
- [ ] Team creation and membership
- [ ] Share a note with friends or teams
- [ ] Delivery status tracking
- [ ] Cloud sync via `@neondatabase/serverless` HTTP polling

### Phase 3 📋 (Planned)
- [ ] Push notifications and reminders
- [ ] Conflict resolution for simultaneous edits
- [ ] Reporting and blocking
- [ ] E2E tests with Playwright
- [ ] Auto-update mechanism

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|---------|
| New note (global) | `Ctrl+Shift+N` |
| Close note window | `Alt+F4` / Esc from header |
| Show/hide all notes | Via tray menu |

---

## Desktop Note Behavior

| State | Description |
|-------|------------|
| Visible | Shown as frameless window over desktop |
| Hidden | Window exists but is hidden |
| Pinned | `always-on-top = true`, glows purple |
| Archived | Removed from desktop, stored in Archived section |
| Deleted | Soft-deleted, not visible anywhere |

When a monitor is disconnected, StickIt detects the display change and automatically repositions off-screen notes onto the primary display.

---

## Data Storage

**Local** (always available, offline):
- **Windows**: `%APPDATA%\sticki-app\sticki.db`
- **macOS**: `~/Library/Application Support/sticki-app/sticki.db`
- **Linux**: `~/.config/sticki-app/sticki.db`

Standard SQLite database (saved by sql.js). Open with any SQLite browser.

**Cloud** (when Neon is configured):
- PostgreSQL on Neon's free tier
- Notes synced on save, pulled on startup and every 15 seconds
- Auth tokens stored locally as JWT (30-day expiry)

---

## Security Notes

- Connection string stored in local SQLite settings, never transmitted elsewhere
- Passwords hashed with bcrypt (cost factor 12) before storage in Neon
- JWT auth tokens signed with a configurable secret stored in local settings
- Auth runs entirely in the privileged Electron main process (not the renderer)
- No hardcoded secrets anywhere in the codebase

---

## Troubleshooting

### Notes don't appear on desktop
- Check the tray icon — notes may be hidden. Click "Show All Notes".
- Use "Find My Notes" in Settings → General to recover off-screen notes.

### App won't start / database error
Delete the local database and restart:
- Windows: `del %APPDATA%\sticki-app\sticki.db`
- macOS/Linux: `rm ~/.config/sticki-app/sticki.db`

### Electron shows blank white screen
- Make sure Vite is running on port 5173 before Electron starts.
- Run `npm run dev` (starts both together).

### Sign in fails / "Neon not configured"
- Open Settings → Account → ⚙ Neon Setup
- Paste your Neon connection string and click Save
- Try signing in again

### Cloud sync not working
- Verify the connection string in Settings is correct
- Check your Neon project is active at [console.neon.tech](https://console.neon.tech)
- The app continues to work offline; syncing resumes automatically when connection is restored

---

## Project Structure

```
sticki-app/
├── electron/
│   ├── main.cjs          # Electron main process (sql.js DB, IPC, auth, Neon sync)
│   └── preload.cjs       # contextBridge — safe IPC exposure to renderer
├── src/
│   ├── components/
│   │   ├── sections/     # Sidebar section views (AllNotes, Friends, Teams, etc.)
│   │   ├── NoteWindow.tsx  # Sticky note frameless window
│   │   ├── DrawingCanvas.tsx
│   │   └── MainLayout.tsx
│   ├── lib/
│   │   ├── electron.ts   # Type-safe IPC bridge (notesApi, authApi, syncApi, friendsApi)
│   │   └── neon.ts       # Neon DB client helpers (used server-side/main process)
│   ├── store/
│   │   ├── notesStore.ts  # Zustand notes state
│   │   └── authStore.ts   # Zustand auth state (JWT token + user)
│   ├── types/index.ts     # Shared TypeScript types
│   └── test/              # Vitest unit tests
├── neon/
│   └── migration.sql      # PostgreSQL schema for Neon
├── .env                   # Your Neon connection string (gitignored)
└── .env.example           # Template
```