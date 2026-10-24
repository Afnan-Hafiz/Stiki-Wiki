# Stiki-Wiki Application Source

This directory contains the full source code for the **Stiki-Wiki** desktop application.

## Structure
- `electron/`: Electron main process (`main.cjs`) handling frameless desktop windows, IPC, SQLite (sql.js), Google OAuth loopback server, and NeonDB sync.
- `src/`: React 18 + TypeScript frontend with Vite 6 and Tailwind CSS.
  - `components/`: UI components including `NoteWindow.tsx` (the realistic physical sticky note window), `NoteCard.tsx`, `AuthView.tsx`, and `MainLayout.tsx`.
  - `components/sections/`: Navigation sections: `DesktopView`, `AllNotes`, `SharedWithMe`, `SentNotes`, `TasksView`, `RemindersView`, `FriendsView`, `TeamsView`, `ArchivedView`, `TrashView`, and `SettingsView`.
  - `store/`: Zustand state management (`notesStore.ts` and `authStore.ts`).
  - `lib/`: Type-safe Electron IPC bridge (`electron.ts`) and NeonDB client helpers (`neon.ts`).
  - `test/`: Vitest test suites.
- `neon/`: PostgreSQL migration scripts for NeonDB (`migration.sql`).

## Scripts
- `npm run dev`: Starts Vite and Electron concurrently for development.
- `npm test`: Runs Vitest unit tests for state, types, and stores.
- `npm run typecheck`: Runs `tsc --noEmit` on the TypeScript project.
- `npm run build`: Compiles production web bundle to `dist/`.
