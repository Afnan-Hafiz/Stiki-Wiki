const { contextBridge, ipcRenderer } = require('electron');

const listenersMap = new Map();

// ─── Expose safe APIs to renderer ─────────────────────────────────────────────
contextBridge.exposeInMainWorld('sticki', {
  // Notes
  notes: {
    getAll: () => ipcRenderer.invoke('notes:getAll'),
    getById: (id) => ipcRenderer.invoke('notes:getById', id),
    create: (data) => ipcRenderer.invoke('notes:create', data),
    update: (id, data) => ipcRenderer.invoke('notes:update', id, data),
    delete: (id) => ipcRenderer.invoke('notes:delete', id),
    archive: (id) => ipcRenderer.invoke('notes:archive', id),
    duplicate: (id) => ipcRenderer.invoke('notes:duplicate', id),
    search: (query) => ipcRenderer.invoke('notes:search', query),
    showAll: () => ipcRenderer.invoke('notes:showAll'),
    hideAll: () => ipcRenderer.invoke('notes:hideAll'),
    recoverPositions: () => ipcRenderer.invoke('notes:recoverPositions'),
    share: (payload) => ipcRenderer.invoke('notes:share', payload),
    getTrash: () => ipcRenderer.invoke('notes:getTrash'),
    restore: (id) => ipcRenderer.invoke('notes:restore', id),
    deletePermanently: (id) => ipcRenderer.invoke('notes:deletePermanently', id),
    emptyTrash: () => ipcRenderer.invoke('notes:emptyTrash'),
    purgeExpired: () => ipcRenderer.invoke('notes:purgeExpired'),
  },

  // Checklist
  checklist: {
    add: (noteId, text) => ipcRenderer.invoke('checklist:add', noteId, text),
    update: (id, data) => ipcRenderer.invoke('checklist:update', id, data),
    delete: (id) => ipcRenderer.invoke('checklist:delete', id),
  },

  // Placement
  placement: {
    update: (noteId, data) => ipcRenderer.invoke('placement:update', noteId, data),
  },

  // Note window actions
  note: {
    show: (noteId) => ipcRenderer.invoke('note:show', noteId),
    hide: (noteId) => ipcRenderer.invoke('note:hide', noteId),
    focus: (noteId) => ipcRenderer.invoke('note:focus', noteId),
    pin: (noteId, pinned) => ipcRenderer.invoke('note:pin', noteId, pinned),
    setColor: (noteId, color) => ipcRenderer.invoke('note:setColor', noteId, color),
  },

  // Main window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    show: () => ipcRenderer.send('window:show'),
  },

  // Note window controls (used inside note windows)
  noteWindow: {
    close: () => ipcRenderer.send('noteWindow:close'),
    minimize: () => ipcRenderer.send('noteWindow:minimize'),
  },

  // Settings
  settings: {
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
  },

  // System info
  system: {
    getDisplays: () => ipcRenderer.invoke('system:getDisplays'),
    getPrimaryDisplay: () => ipcRenderer.invoke('system:getPrimaryDisplay'),
  },

  // File operations
  file: {
    openDialog: (options) => ipcRenderer.invoke('file:openDialog', options),
    read: (filePath) => ipcRenderer.invoke('file:read', filePath),
  },

  // External links
  shell: {
    openExternal: (url) => ipcRenderer.send('shell:openExternal', url),
  },

  // Notifications
  notification: {
    show: (title, body) => ipcRenderer.invoke('notification:show', title, body),
  },

  // Auth (Neon — bcrypt+JWT runs in main process)
  auth: {
    configure: (payload) => ipcRenderer.invoke('auth:configure', payload),
    signUp: (payload) => ipcRenderer.invoke('auth:signUp', payload),
    signIn: (payload) => ipcRenderer.invoke('auth:signIn', payload),
    verify: (token) => ipcRenderer.invoke('auth:verify', token),
    requestPasswordReset: (email) => ipcRenderer.invoke('auth:requestPasswordReset', email),
    resetPassword: (payload) => ipcRenderer.invoke('auth:resetPassword', payload),
    googleSignIn: () => ipcRenderer.invoke('auth:googleSignIn'),
    deleteAccount: (userId) => ipcRenderer.invoke('auth:deleteAccount', userId),
  },

  // Cloud sync
  sync: {
    pushNote: (note) => ipcRenderer.invoke('sync:pushNote', note),
    pullNotes: (payload) => ipcRenderer.invoke('sync:pullNotes', payload),
    pollIncoming: (userId) => ipcRenderer.invoke('sync:pollIncoming', userId),
  },

  // Friends
  friends: {
    search: (payload) => ipcRenderer.invoke('friends:search', payload),
    getAll: (userId) => ipcRenderer.invoke('friends:getAll', userId),
    getPending: (userId) => ipcRenderer.invoke('friends:getPending', userId),
    sendRequest: (payload) => ipcRenderer.invoke('friends:sendRequest', payload),
    respond: (payload) => ipcRenderer.invoke('friends:respond', payload),
  },

  // Event listeners
  on: (channel, callback) => {
    const allowed = [
      'notes:updated',
      'note:resized',
      'note:colorChanged',
      'sync:incoming',
    ];
    if (allowed.includes(channel) && typeof callback === 'function') {
      const subscription = (_, ...args) => callback(...args);
      if (!listenersMap.has(channel)) {
        listenersMap.set(channel, new Map());
      }
      listenersMap.get(channel).set(callback, subscription);
      ipcRenderer.on(channel, subscription);
    }
  },

  off: (channel, callback) => {
    if (listenersMap.has(channel)) {
      const channelListeners = listenersMap.get(channel);
      const subscription = channelListeners.get(callback);
      if (subscription) {
        ipcRenderer.removeListener(channel, subscription);
        channelListeners.delete(callback);
      }
    }
  },

  // Get URL params (for note windows)
  getURLParams: () => {
    try {
      const params = new URLSearchParams(window.location.search);
      return Object.fromEntries(params.entries());
    } catch {
      return {};
    }
  },
});
