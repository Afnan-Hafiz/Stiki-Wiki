// Type-safe bridge to Electron's contextBridge API
// Falls back gracefully when running in a browser (e.g., during testing)

import type { Note, NotePlacement, ChecklistItem, AppSettings, DisplayInfo } from '../types';

// Check if we're running in Electron
const isElectron = typeof window !== 'undefined' && 'sticki' in window;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const api = isElectron ? (window as any).sticki : null;

function notAvailable(name: string): never {
  throw new Error(`${name} is not available outside of Electron`);
}

// â”€â”€â”€ Notes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const notesApi = {
  getAll: (): Promise<Note[]> =>
    api ? api.notes.getAll() : Promise.resolve([]),

  getById: (id: string): Promise<Note | null> =>
    api ? api.notes.getById(id) : Promise.resolve(null),

  create: (data: Partial<Note> & { x?: number; y?: number }): Promise<Note | null> =>
    api ? api.notes.create(data) : Promise.resolve(null),

  update: (id: string, data: Partial<Note>): Promise<Note | null> =>
    api ? api.notes.update(id, data) : Promise.resolve(null),

  delete: (id: string): Promise<boolean> =>
    api ? api.notes.delete(id) : Promise.resolve(false),

  archive: (id: string): Promise<boolean> =>
    api ? api.notes.archive(id) : Promise.resolve(false),

  duplicate: (id: string): Promise<Note | null> =>
    api ? api.notes.duplicate(id) : Promise.resolve(null),

  search: (query: string): Promise<Note[]> =>
    api ? api.notes.search(query) : Promise.resolve([]),

  showAll: (): Promise<boolean> =>
    api ? api.notes.showAll() : Promise.resolve(false),

  hideAll: (): Promise<boolean> =>
    api ? api.notes.hideAll() : Promise.resolve(false),

  recoverPositions: (): Promise<boolean> =>
    api ? api.notes.recoverPositions() : Promise.resolve(false),

  getTrash: (): Promise<Note[]> =>
    api ? api.notes.getTrash() : Promise.resolve([]),

  restore: (id: string): Promise<Note | null> =>
    api ? api.notes.restore(id) : Promise.resolve(null),

  deletePermanently: (id: string): Promise<boolean> =>
    api ? api.notes.deletePermanently(id) : Promise.resolve(false),

  emptyTrash: (): Promise<boolean> =>
    api ? api.notes.emptyTrash() : Promise.resolve(false),

  purgeExpired: (): Promise<boolean> =>
    api ? api.notes.purgeExpired() : Promise.resolve(false),
};

// â”€â”€â”€ Checklist â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const checklistApi = {
  add: (noteId: string, text: string): Promise<ChecklistItem | null> =>
    api ? api.checklist.add(noteId, text) : Promise.resolve(null),

  update: (id: string, data: Partial<ChecklistItem>): Promise<boolean> =>
    api ? api.checklist.update(id, data) : Promise.resolve(false),

  delete: (id: string): Promise<boolean> =>
    api ? api.checklist.delete(id) : Promise.resolve(false),
};

// â”€â”€â”€ Placement â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const placementApi = {
  update: (noteId: string, data: Partial<NotePlacement>): Promise<boolean> =>
    api ? api.placement.update(noteId, data) : Promise.resolve(false),
};

// â”€â”€â”€ Note window actions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const noteWindowApi = {
  show: (noteId: string): Promise<boolean> =>
    api ? api.note.show(noteId) : Promise.resolve(false),

  hide: (noteId: string): Promise<boolean> =>
    api ? api.note.hide(noteId) : Promise.resolve(false),

  focus: (noteId: string): Promise<boolean> =>
    api ? api.note.focus(noteId) : Promise.resolve(false),

  pin: (noteId: string, pinned: boolean): Promise<boolean> =>
    api ? api.note.pin(noteId, pinned) : Promise.resolve(false),

  setColor: (noteId: string, color: string): Promise<boolean> =>
    api ? api.note.setColor(noteId, color) : Promise.resolve(false),

  close: (): void => { api?.noteWindow.close(); },
  minimize: (): void => { api?.noteWindow.minimize(); },
};

// â”€â”€â”€ Main window controls â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const windowApi = {
  minimize: (): void => { api?.window.minimize(); },
  maximize: (): void => { api?.window.maximize(); },
  close: (): void => { api?.window.close(); },
  show: (): void => { api?.window.show(); },
};

// â”€â”€â”€ Settings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const settingsApi = {
  get: (key: string): Promise<string | null> =>
    api ? api.settings.get(key) : Promise.resolve(null),

  set: (key: string, value: string): Promise<boolean> =>
    api ? api.settings.set(key, value) : Promise.resolve(false),

  getAll: (): Promise<AppSettings> =>
    api ? api.settings.getAll() : Promise.resolve({} as AppSettings),
};

// â”€â”€â”€ System â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const systemApi = {
  getDisplays: (): Promise<DisplayInfo[]> =>
    api ? api.system.getDisplays() : Promise.resolve([]),

  getPrimaryDisplay: (): Promise<DisplayInfo | null> =>
    api ? api.system.getPrimaryDisplay() : Promise.resolve(null),
};

// â”€â”€â”€ Files â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const fileApi = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  openDialog: (options: Record<string, unknown>): Promise<{ canceled: boolean; filePaths: string[] }> =>
    api ? api.file.openDialog(options) : Promise.reject(notAvailable('fileApi.openDialog')),

  read: (filePath: string): Promise<{ success: boolean; data?: string; mime?: string; error?: string }> =>
    api ? api.file.read(filePath) : Promise.resolve({ success: false, error: 'Not in Electron' }),
};

// â”€â”€â”€ Shell â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const shellApi = {
  openExternal: (url: string): void => { api?.shell.openExternal(url); },
};

// â”€â”€â”€ Notifications â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const notificationApi = {
  show: (title: string, body: string): Promise<boolean> =>
    api ? api.notification.show(title, body) : Promise.resolve(false),
};

// â”€â”€â”€ Events â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const eventsApi = {
  on: (channel: string, callback: (...args: unknown[]) => void): void => {
    api?.on(channel, callback);
  },
  off: (channel: string, callback: (...args: unknown[]) => void): void => {
    api?.off(channel, callback);
  },
};

// â”€â”€â”€ URL params (for note windows) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const getURLParams = (): Record<string, string> => {
  if (api) return api.getURLParams();
  const params = new URLSearchParams(window.location.search);
  return Object.fromEntries(params.entries());
};

// ─── Auth (Neon / bcrypt / JWT — runs in main process) ───────────────────────
export interface AuthResult {
  user?: { id: string; email: string; username: string; display_name: string; avatar_url: string | null; account_status: string; created_at: string };
  accessToken?: string;
  error?: string;
}

export const authApi = {
  configure: (payload: { connectionString?: string; jwtSecret?: string; googleClientId?: string; googleClientSecret?: string }): Promise<{ success: boolean }> =>
    api ? api.auth.configure(payload) : Promise.resolve({ success: false }),
  signUp: (payload: { email: string; username: string; password: string; displayName?: string }): Promise<AuthResult> =>
    api ? api.auth.signUp(payload) : Promise.reject(new Error('Not in Electron')),
  signIn: (payload: { email: string; password: string }): Promise<AuthResult> =>
    api ? api.auth.signIn(payload) : Promise.reject(new Error('Not in Electron')),
  verify: (token: string): Promise<{ valid: boolean; payload?: unknown }> =>
    api ? api.auth.verify(token) : Promise.resolve({ valid: false }),
  requestPasswordReset: (email: string): Promise<{ success: boolean; message: string; demoToken?: string; error?: string }> =>
    api ? api.auth.requestPasswordReset(email) : Promise.resolve({ success: false, message: '', error: 'Not in Electron' }),
  resetPassword: (payload: { token: string; newPassword: string }): Promise<{ success: boolean; message?: string; error?: string }> =>
    api ? api.auth.resetPassword(payload) : Promise.resolve({ success: false, error: 'Not in Electron' }),
  googleSignIn: (): Promise<AuthResult & { configured?: boolean; instructions?: string }> =>
    api ? api.auth.googleSignIn() : Promise.resolve({ error: 'Not in Electron' }),
  deleteAccount: (userId: string): Promise<{ success: boolean; error?: string }> =>
    api ? api.auth.deleteAccount(userId) : Promise.resolve({ success: false, error: 'Not in Electron' }),
};

// ─── Cloud sync ───────────────────────────────────────────────────────────────
export const syncApi = {
  pushNote: (note: Record<string, unknown>): Promise<{ success: boolean; error?: string }> =>
    api ? api.sync.pushNote(note) : Promise.resolve({ success: false }),
  pullNotes: (payload: { userId: string; since: string }): Promise<{ success: boolean; notes: unknown[] }> =>
    api ? api.sync.pullNotes(payload) : Promise.resolve({ success: false, notes: [] }),
  pollIncoming: (userId: string): Promise<unknown[]> =>
    api ? api.sync.pollIncoming(userId) : Promise.resolve([]),
};

// ─── Friends ─────────────────────────────────────────────────────────────────
export const friendsApi = {
  search: (payload: { query: string; excludeUserId: string }): Promise<unknown[]> =>
    api ? api.friends.search(payload) : Promise.resolve([]),
  getAll: (userId: string): Promise<unknown[]> =>
    api ? api.friends.getAll(userId) : Promise.resolve([]),
  getPending: (userId: string): Promise<unknown[]> =>
    api ? api.friends.getPending(userId) : Promise.resolve([]),
  sendRequest: (payload: { requesterId: string; recipientId: string }): Promise<{ success?: boolean; error?: string }> =>
    api ? api.friends.sendRequest(payload) : Promise.resolve({ error: 'Not in Electron' }),
  respond: (payload: { friendshipId: string; userId: string; accept: boolean }): Promise<{ success?: boolean; error?: string }> =>
    api ? api.friends.respond(payload) : Promise.resolve({ error: 'Not in Electron' }),
};

// ─── Note sharing ─────────────────────────────────────────────────────────────
export const shareApi = {
  share: (payload: { noteId: string; senderId: string; recipientId: string; permission?: string }): Promise<{ success?: boolean; error?: string }> =>
    api ? api.notes.share(payload) : Promise.resolve({ error: 'Not in Electron' }),
};

export const IS_ELECTRON = isElectron;

