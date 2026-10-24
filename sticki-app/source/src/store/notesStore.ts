import { create } from 'zustand';
import type { Note, NavSection } from '../types';
import { notesApi } from '../lib/electron';

export type SortOption = 'updated' | 'created' | 'title' | 'alpha-desc' | 'urgency' | 'color' | 'type';
export type ViewMode = 'canvas' | 'grid' | 'list';

interface NotesState {
  notes: Note[];
  trashNotes: Note[];
  loading: boolean;
  searchQuery: string;
  selectedNoteId: string | null;
  activeSection: NavSection;
  sidebarCollapsed: boolean;
  filterColor: string | null;
  filterTag: string | null;
  sortBy: SortOption;
  viewMode: ViewMode;

  // Actions
  loadNotes: () => Promise<void>;
  loadTrash: () => Promise<void>;
  setNotes: (notes: Note[]) => void;
  addNote: (note: Note) => void;
  updateNote: (id: string, data: Partial<Note>) => void;
  removeNote: (id: string) => void;
  restoreNote: (id: string) => Promise<void>;
  deletePermanently: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  setSearchQuery: (q: string) => void;
  setSelectedNoteId: (id: string | null) => void;
  setActiveSection: (section: NavSection) => void;
  toggleSidebar: () => void;
  setFilterColor: (color: string | null) => void;
  setFilterTag: (tag: string | null) => void;
  setSortBy: (sort: SortOption) => void;
  setViewMode: (mode: ViewMode) => void;

  // Computed
  getFilteredNotes: () => Note[];
  getArchivedNotes: () => Note[];
  getTaskNotes: () => Note[];
  getReminderNotes: () => Note[];
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  trashNotes: [],
  loading: false,
  searchQuery: '',
  selectedNoteId: null,
  activeSection: 'desktop',
  sidebarCollapsed: false,
  filterColor: null,
  filterTag: null,
  sortBy: 'updated',
  viewMode: 'canvas',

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

  loadTrash: async () => {
    try {
      const trash = await notesApi.getTrash();
      set({ trashNotes: trash || [] });
    } catch (err) {
      console.error('[Store] Failed to load trash:', err);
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
    set((state) => {
      const target = state.notes.find((n) => n.id === id);
      const remaining = state.notes.filter((n) => n.id !== id);
      const trash = target ? [{ ...target, is_deleted: 1, deleted_at: new Date().toISOString() }, ...state.trashNotes] : state.trashNotes;
      return { notes: remaining, trashNotes: trash };
    }),

  restoreNote: async (id) => {
    await notesApi.restore(id);
    const restored = await notesApi.getById(id);
    if (restored) {
      set((state) => ({
        trashNotes: state.trashNotes.filter((n) => n.id !== id),
        notes: [restored, ...state.notes],
      }));
    }
  },

  deletePermanently: async (id) => {
    await notesApi.deletePermanently(id);
    set((state) => ({
      trashNotes: state.trashNotes.filter((n) => n.id !== id),
      notes: state.notes.filter((n) => n.id !== id),
    }));
  },

  emptyTrash: async () => {
    await notesApi.emptyTrash();
    set({ trashNotes: [] });
  },

  setSearchQuery: (q) => set({ searchQuery: q }),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),
  setActiveSection: (section) => set({ activeSection: section }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setFilterColor: (color) => set({ filterColor: color }),
  setFilterTag: (tag) => set({ filterTag: tag }),
  setSortBy: (sortBy) => set({ sortBy }),
  setViewMode: (viewMode) => set({ viewMode }),

  getFilteredNotes: () => {
    const { notes, searchQuery, activeSection, filterColor, filterTag, sortBy } = get();
    let filtered = notes.filter((n) => !n.is_deleted);

    if (activeSection === 'all-notes' || activeSection === 'desktop') {
      filtered = filtered.filter((n) => !n.is_archived);
    } else if (activeSection === 'archived') {
      filtered = filtered.filter((n) => n.is_archived);
    } else if (activeSection === 'tasks') {
      filtered = filtered.filter(
        (n) => n.note_type === 'checklist' || (n.checklist_items?.length ?? 0) > 0
      );
    } else if (activeSection === 'reminders') {
      filtered = filtered.filter((n) => !!n.reminder_at && !n.is_archived);
    } else if (activeSection === 'shared-with-me') {
      filtered = filtered.filter((n) => n.owner_id !== 'local' && !n.is_archived);
    }

    if (filterColor) {
      filtered = filtered.filter((n) => n.color === filterColor);
    }

    if (filterTag) {
      filtered = filtered.filter((n) => {
        try {
          const tags: string[] = JSON.parse(n.tags || '[]');
          return tags.includes(filterTag);
        } catch {
          return false;
        }
      });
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

    // Sort
    return [...filtered].sort((a, b) => {
      if (sortBy === 'updated') {
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
      if (sortBy === 'created') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'alpha-desc') {
        return (b.title || '').localeCompare(a.title || '');
      }
      if (sortBy === 'urgency') {
        const getUrgencyScore = (n: typeof a) => {
          if (n.reminder_at) return new Date(n.reminder_at).getTime();
          const firstIncompleteDue = n.checklist_items?.find((i) => !i.is_completed && i.due_at)?.due_at;
          if (firstIncompleteDue) return new Date(firstIncompleteDue).getTime();
          return Infinity;
        };
        return getUrgencyScore(a) - getUrgencyScore(b);
      }
      if (sortBy === 'color') {
        return (a.color || '').localeCompare(b.color || '');
      }
      if (sortBy === 'type') {
        return (a.note_type || '').localeCompare(b.note_type || '');
      }
      return 0;
    });
  },

  getArchivedNotes: () => get().notes.filter((n) => n.is_archived && !n.is_deleted),

  getTaskNotes: () =>
    get().notes.filter(
      (n) =>
        !n.is_deleted &&
        !n.is_archived &&
        (n.note_type === 'checklist' || (n.checklist_items?.length ?? 0) > 0)
    ),

  getReminderNotes: () =>
    get().notes.filter((n) => !n.is_deleted && !n.is_archived && !!n.reminder_at),
}));
