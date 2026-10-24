# Stiki-Wiki 📌

> **Modern Desktop Sticky-Notes Workspace & Collaboration Engine**  
> Create notes directly on your desktop wallpaper, organize tasks and reminders, and share notes with friends or teammates so they appear on each other's desktops.

---

## 🌟 Key Features & Redesign Highlights

### 1. Realistic Physical Sticky-Note Appearance
- **Translucent Scotch Tape**: Authentic semi-transparent angled adhesive tape strip holding the note in the top-left corner with realistic texture and depth.
- **Ruled Paper & Contours**: Subtle horizontal notebook guide lines, soft organic paper corners, and a tailored drop shadow that feels like physical paper resting on your desktop wallpaper.
- **Dynamic Font Switching**: Switch seamlessly between:
  - ✍️ **Handwriting** (`Caveat` / `Kalam`) — organic, physical handwritten aesthetic.
  - 🔤 **Clean Sans** (`Inter` / system) — sharp, high-readability modern layout.
  - 💻 **Monospace** (`JetBrains Mono`) — code snippets, tabular data, and lists.
- **Note Colors**: Curated HSL palette: Yellow (`#FFF3A3`), Lavender (`#E8D5FF`), Blue (`#C8E6FF`), Mint (`#C8F0E8`), Peach (`#FFD8C0`), Pink (`#FFD0E0`), White (`#FFFFFF`), Gray (`#F0F0F0`).
- **Rich Media & Tools**:
  - Rich text formatting (Bold, Italic, Strikethrough, Headings, Bullet lists, Code).
  - Interactive checklists with real-time completion tracking.
  - Freehand drawing canvas (pen, highlighter, eraser, undo/redo).
  - Image paste directly from clipboard or file system.
  - Integrated reminder picker with notification alerts.
  - Pin always-on-top toggle, minimize, and close controls.

### 2. Streamlined Startup & Authentication Experience
- **Eliminated Setup Wizard**: The legacy setup wizard has been completely removed.
- **Polished Entry Hub**: When signed out, users see a productivity-first Sign-In / Sign-Up / Recovery portal or can immediately enter **Guest Mode** for offline note-taking.
- **Native Google OAuth 2.0**: Native loopback server flow (RFC 8252 compliant) for 1-click Google sign-in directly on the desktop.
- **Email & Password**: Secure bcrypt password hashing (cost factor 12) and JWT session management.
- **Forgot Password Flow**: Request reset token and reset password with validation.
- **Account Deletion**: Full GDPR-compliant self-service account deletion with remote cloud data cleanup.

### 3. Full-Featured Navigation & Workspaces
- **My Desktop (`/desktop`)**: Live overview of notes positioned across your monitors with quick focus, show/hide all, and screen recovery.
- **All Notes (`/all-notes`)**: Switch between **Physical Grid View** and **List View** with tag filters, color chips, and quick desktop actions.
- **Shared With Me & Sent Notes**: Desktop-to-desktop note delivery system for collaborating with teammates.
- **Tasks (`/tasks`)**: Unified task hub aggregating all checklist items across all sticky notes.
- **Reminders (`/reminders`)**: Scheduled alert center grouping reminders into Upcoming, Today, and Overdue with quick snooze (+1h, Tomorrow) and desktop note links.
- **Friends & Teams**: Social graph for finding users, sending invites, and forming collaborative note boards.
- **Archived (`/archived`)**: Clean storage for finished notes without cluttering your desktop.
- **Trash (`/trash`)**: 
  - Soft-delete recovery system.
  - **30-Day Expiry Countdown**: Visual indicators and badges for days remaining.
  - Single-click **Restore Note** or **Delete Permanently**.
  - **Empty Trash** and **Automatic 30-day Purge** on app startup and interval.
- **Settings (6 Dedicated Tabs)**:
  1. **Account**: Profile overview, Google OAuth status, display name, password reset, and Danger Zone.
  2. **Appearance**: Dark / Light / System theme toggle, default note color, default font, tape style, and live preview.
  3. **Desktop Behavior**: Windows auto-start on boot, global shortcut (`Ctrl+Shift+N`), multi-monitor position recovery.
  4. **Synchronization**: NeonDB serverless PostgreSQL connection status, pooled connection testing, and offline queue.
  5. **Privacy & Sharing**: Desktop access control (`Anyone`, `Friends only`, `None`), notifications toggle.
  6. **Storage & Maintenance**: SQLite statistics, cache vacuum, 30-day trash auto-cleanup.

---

## 🏗️ Architecture

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Desktop Shell** | Electron 34 | Frameless transparent windows, system tray, multi-display geometry, loopback server |
| **Frontend** | React 18 + TypeScript | Component architecture with strict typing |
| **Build Tool** | Vite 6 | Fast HMR and optimized production bundles |
| **Styling** | Tailwind CSS v3 + Vanilla CSS | Modern glassmorphic tokens, paper textures, and typography |
| **State** | Zustand + Zustand Persist | Client state for notes, trash, reminders, and auth sessions |
| **Local DB** | sql.js (pure JS WASM SQLite) | Zero-compilation offline database stored in `%APPDATA%\sticki-app\sticki.db` |
| **Cloud DB** | **NeonDB** (Serverless PostgreSQL) | Non-destructive schema, pooled connection, cloud backup, and sharing |
| **Testing** | Vitest + jsdom | Unit and integration test suite |

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+ (tested with Node 20 and 24)
- npm 9+
- A Neon project (configured in `.env` or in Settings)

### Running in Development
```bash
# 1. Navigate to source directory
cd sticki-app/source

# 2. Install dependencies (pure JS — no Visual Studio C++ compilers needed)
npm install --legacy-peer-deps

# 3. Start Vite dev server and Electron
npm run dev
```

### Running Tests
```bash
cd sticki-app/source
npm test
```

### Type Checking
```bash
cd sticki-app/source
npm run typecheck
```

### Building for Production
```bash
cd sticki-app/source
npm run build
```

---

## 🌐 Neon Database Setup

Stiki-Wiki uses **Neon Serverless PostgreSQL** for cloud sync, user authentication, and desktop note sharing.

### Active Production Project
- **Project ID**: `still-sea-68411291`
- **Database**: `sticki-app`
- **Region**: `aws-us-east-1`

### Schema Upgrades & Migrations
The SQL schema is located at [`sticki-app/source/neon/migration.sql`](file:///G:/Stiki-Wiki/sticki-app/source/neon/migration.sql). It contains idempotent, non-destructive definitions for:
- `users`: `google_id`, `reset_token`, `reset_token_expires_at`
- `notes`: `deleted_at`, `reminder_at`, `tags`, `font_family`, `drawing_data`, `attachments`
- `note_placements`: `x`, `y`, `width`, `height`, `rotation`, `is_visible`, `is_pinned`
- `note_shares`: desktop-to-desktop note delivery and permissions
- `friendships` & `teams`: social and collaborative spaces

---

## ⌨️ Shortcuts

| Action | Shortcut |
|--------|----------|
| **New Desktop Sticky Note** | `Ctrl + Shift + N` |
| **Close / Dismiss Note** | `Esc` / Close Button |
| **Toggle Desktop Visibility** | System Tray Menu |
| **Bring Off-Screen Notes Home** | Settings → Desktop Behavior → Recover Positions |

---

## 📄 License & Credits
Built with ❤️ by Afnan Hafiz.  
Designed for productive, distraction-free desktop note taking.