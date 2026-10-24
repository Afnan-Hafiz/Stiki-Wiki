import { describe, it, expect, beforeEach } from 'vitest';
import { useNotesStore } from '../store/notesStore';
import type { Note } from '../types';

// Sample note factory
function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: Math.random().toString(36).slice(2),
    title: 'Test Note',
    content: 'Hello world',
    note_type: 'text',
    color: '#FFF3A3',
    owner_id: 'local',
    is_private: 1,
    is_archived: 0,
    is_deleted: 0,
    attachments: '[]',
    version: 1,
    sync_status: 'local',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    checklist_items: [],
    ...overrides,
  };
}

describe('notesStore', () => {
  beforeEach(() => {
    useNotesStore.setState({
      notes: [],
      trashNotes: [],
      loading: false,
      searchQuery: '',
      filterColor: null,
      filterTag: null,
      sortBy: 'updated',
      activeSection: 'all-notes',
    });
  });

  it('starts with empty notes', () => {
    expect(useNotesStore.getState().notes).toHaveLength(0);
  });

  it('adds a note', () => {
    const note = makeNote();
    useNotesStore.getState().addNote(note);
    expect(useNotesStore.getState().notes).toHaveLength(1);
  });

  it('updates a note', () => {
    const note = makeNote();
    useNotesStore.getState().addNote(note);
    useNotesStore.getState().updateNote(note.id, { title: 'Updated Title' });
    const updated = useNotesStore.getState().notes.find((n) => n.id === note.id);
    expect(updated?.title).toBe('Updated Title');
  });

  it('removes a note', () => {
    const note = makeNote();
    useNotesStore.getState().addNote(note);
    useNotesStore.getState().removeNote(note.id);
    expect(useNotesStore.getState().notes).toHaveLength(0);
  });

  it('filters out deleted notes', () => {
    const active = makeNote({ title: 'Active' });
    const deleted = makeNote({ title: 'Deleted', is_deleted: 1 });
    useNotesStore.getState().addNote(active);
    useNotesStore.getState().addNote(deleted);
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Active');
  });

  it('searches by title', () => {
    const note1 = makeNote({ title: 'Shopping list', content: 'Buy milk' });
    const note2 = makeNote({ title: 'Work tasks', content: 'Finish report' });
    useNotesStore.getState().addNote(note1);
    useNotesStore.getState().addNote(note2);
    useNotesStore.getState().setSearchQuery('shopping');
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Shopping list');
  });

  it('searches by content', () => {
    const note1 = makeNote({ title: 'Note 1', content: 'Buy milk urgently' });
    const note2 = makeNote({ title: 'Note 2', content: 'Finish report' });
    useNotesStore.getState().addNote(note1);
    useNotesStore.getState().addNote(note2);
    useNotesStore.getState().setSearchQuery('milk');
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].content).toContain('milk');
  });

  it('returns archived notes separately', () => {
    const active = makeNote({ title: 'Active', is_archived: 0 });
    const archived = makeNote({ title: 'Archived', is_archived: 1 });
    useNotesStore.getState().addNote(active);
    useNotesStore.getState().addNote(archived);
    const archivedNotes = useNotesStore.getState().getArchivedNotes();
    expect(archivedNotes).toHaveLength(1);
    expect(archivedNotes[0].title).toBe('Archived');
  });

  it('does not show archived notes in all-notes view', () => {
    const active = makeNote({ title: 'Active', is_archived: 0 });
    const archived = makeNote({ title: 'Archived', is_archived: 1 });
    useNotesStore.getState().addNote(active);
    useNotesStore.getState().addNote(archived);
    useNotesStore.setState({ activeSection: 'all-notes' });
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered.every((n) => !n.is_archived)).toBe(true);
  });

  it('returns task notes with checklist type', () => {
    const textNote = makeNote({ note_type: 'text' });
    const taskNote = makeNote({
      note_type: 'checklist',
      checklist_items: [{
        id: '1', note_id: 'x', text: 'Do thing', is_completed: 0, sort_order: 0,
        version: 1, created_at: '', updated_at: '',
      }],
    });
    useNotesStore.getState().addNote(textNote);
    useNotesStore.getState().addNote(taskNote);
    const tasks = useNotesStore.getState().getTaskNotes();
    expect(tasks.some((n) => n.note_type === 'checklist')).toBe(true);
  });

  it('clears search results when query is empty', () => {
    const note1 = makeNote({ title: 'First note' });
    const note2 = makeNote({ title: 'Second note' });
    useNotesStore.getState().addNote(note1);
    useNotesStore.getState().addNote(note2);
    useNotesStore.getState().setSearchQuery('First');
    expect(useNotesStore.getState().getFilteredNotes()).toHaveLength(1);
    useNotesStore.getState().setSearchQuery('');
    expect(useNotesStore.getState().getFilteredNotes()).toHaveLength(2);
  });

  it('moves note to trash on removeNote', () => {
    const note = makeNote({ title: 'To Delete' });
    useNotesStore.getState().addNote(note);
    expect(useNotesStore.getState().notes).toHaveLength(1);
    useNotesStore.getState().removeNote(note.id);
    expect(useNotesStore.getState().notes).toHaveLength(0);
    expect(useNotesStore.getState().trashNotes).toHaveLength(1);
    expect(useNotesStore.getState().trashNotes[0].is_deleted).toBe(1);
  });

  it('filters notes by color', () => {
    const yellowNote = makeNote({ title: 'Yellow Note', color: '#FFF3A3' });
    const blueNote = makeNote({ title: 'Blue Note', color: '#C8E6FF' });
    useNotesStore.getState().addNote(yellowNote);
    useNotesStore.getState().addNote(blueNote);
    useNotesStore.getState().setFilterColor('#C8E6FF');
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Blue Note');
  });

  it('filters notes by tag', () => {
    const tagged = makeNote({ title: 'Work', tags: JSON.stringify(['work', 'important']) });
    const untagged = makeNote({ title: 'Personal', tags: JSON.stringify(['home']) });
    useNotesStore.getState().addNote(tagged);
    useNotesStore.getState().addNote(untagged);
    useNotesStore.getState().setFilterTag('work');
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].title).toBe('Work');
  });

  it('retrieves notes with reminders', () => {
    const withReminder = makeNote({ title: 'Doctor', reminder_at: new Date().toISOString() });
    const withoutReminder = makeNote({ title: 'Idea', reminder_at: null });
    useNotesStore.getState().addNote(withReminder);
    useNotesStore.getState().addNote(withoutReminder);
    const reminderNotes = useNotesStore.getState().getReminderNotes();
    expect(reminderNotes).toHaveLength(1);
    expect(reminderNotes[0].title).toBe('Doctor');
  });

  it('sorts notes by title', () => {
    const noteZ = makeNote({ title: 'Zebra' });
    const noteA = makeNote({ title: 'Apple' });
    useNotesStore.getState().addNote(noteZ);
    useNotesStore.getState().addNote(noteA);
    useNotesStore.getState().setSortBy('title');
    const filtered = useNotesStore.getState().getFilteredNotes();
    expect(filtered[0].title).toBe('Apple');
    expect(filtered[1].title).toBe('Zebra');
  });
});
