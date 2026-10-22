import { create } from 'zustand';
import type { Note, NavSection } from '../types';
import { notesApi } from '../lib/electron';

interface NotesState {
  notes: Note[];
  loading: boolean;
  searchQuery: string;
  selectedNoteId: string | null;
  activeSection: NavSection;
  sidebarCollapsed: boolean;

  // Actions
  loadNotes: () => Promise<void>;
  setNotes: (notes: Note[]) => void;
  addNote: (note: Note) => void;
  updateNote: (id: string, data: Partial<Note>) => void;
  removeNote: (id: string) => void;
  setSearchQuery: (q: string) => void;
  setSelectedNoteId: (id: string | null) => void;
  setActiveSection: (section: NavSection) => void;
  toggleSidebar: () => void;

  // Computed
  getFilteredNotes: () => Note[];
  getArchivedNotes: () => Note[];
  getTaskNotes: () => Note[];
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  loading: false,
  searchQuery: '',
  selectedNoteId: null,
  activeSection: 'all-notes',
  sidebarCollapsed: false,

  loadNotes: async () => {
    set({ loading: true });
    try {
      const notes = await notesApi.getAll();
      set({ notes: notes || [], loading: false });
    } catch (err) {
      console.error('[Store] Failed to load notes:', err);
      set({ loading: false });
    }
  },

  setNotes: (notes) => set({ notes }),

  addNote: (note) =>
    set((state) => ({ notes: [note, ...state.notes] })),

  updateNote: (id, data) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...data } : n)),
    })),

  removeNote: (id) =>
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),

  setSearchQuery: (q) => set({ searchQuery: q }),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),
  setActiveSection: (section) => set({ activeSection: section }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  getFilteredNotes: () => {
    const { notes, searchQuery, activeSection } = get();
    let filtered = notes.filter((n) => !n.is_deleted);

    if (activeSection === 'all-notes') {
      filtered = filtered.filter((n) => !n.is_archived);
    } else if (activeSection === 'archived') {
      filtered = filtered.filter((n) => n.is_archived);
    } else if (activeSection === 'tasks') {
      filtered = filtered.filter(
        (n) => n.note_type === 'checklist' || (n.checklist_items?.length ?? 0) > 0
      );
    } else if (activeSection === 'shared-with-me') {
      filtered = filtered.filter((n) => n.owner_id !== 'local' && !n.is_archived);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.checklist_items?.some((i) => i.text.toLowerCase().includes(q))
      );
    }

    return filtered;
  },

  getArchivedNotes: () => get().notes.filter((n) => n.is_archived && !n.is_deleted),

  getTaskNotes: () =>
    get().notes.filter(
      (n) =>
        !n.is_deleted &&
        !n.is_archived &&
        (n.note_type === 'checklist' || (n.checklist_items?.length ?? 0) > 0)
    ),
}));
