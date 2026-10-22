// Test setup — mock the Electron IPC bridge for unit tests
// (No @testing-library/jest-dom needed for store/utility tests)

// Mock the sticki global that the preload script exposes
Object.defineProperty(window, 'sticki', {
  value: {
    notes: {
      getAll: async () => [],
      getById: async () => null,
      create: async () => null,
      update: async () => null,
      delete: async () => true,
      archive: async () => true,
      duplicate: async () => null,
      search: async () => [],
      showAll: async () => true,
      hideAll: async () => true,
      recoverPositions: async () => true,
    },
    checklist: { add: async () => null, update: async () => true, delete: async () => true },
    placement: { update: async () => true },
    note: { show: async () => true, hide: async () => true, focus: async () => true, pin: async () => true, setColor: async () => true },
    noteWindow: { close: () => {}, minimize: () => {} },
    window: { minimize: () => {}, maximize: () => {}, close: () => {}, show: () => {} },
    settings: { get: async () => null, set: async () => true, getAll: async () => ({}) },
    system: { getDisplays: async () => [], getPrimaryDisplay: async () => null },
    file: { openDialog: async () => ({ canceled: true, filePaths: [] }), read: async () => ({ success: false }) },
    shell: { openExternal: () => {} },
    notification: { show: async () => true },
    on: () => {},
    off: () => {},
    getURLParams: () => ({}),
  },
  writable: false,
  configurable: true,
});
