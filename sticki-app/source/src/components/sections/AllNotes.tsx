import { motion, AnimatePresence } from 'framer-motion';
import { Plus, StickyNote, Calendar, Tag, ExternalLink, Archive, Trash2, Clock, CheckSquare } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi, noteWindowApi } from '../../lib/electron';
import toast from 'react-hot-toast';
import type { Note } from '../../types';

export function AllNotes() {
  const { addNote, removeNote, updateNote, viewMode } = useNotesStore();
  const filteredNotes = useNotesStore((s) => s.getFilteredNotes());

  const handleCreateNote = async () => {
    const note = await notesApi.create({});
    if (note) {
      addNote(note);
      toast.success('Note created on your desktop!');
    }
  };

  const handleArchive = async (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    await notesApi.archive(note.id);
    updateNote(note.id, { is_archived: 1 });
    toast.success('Note moved to Archive');
  };

  const handleDelete = async (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    await notesApi.delete(note.id);
    removeNote(note.id);
    toast.success('Note moved to Trash');
  };

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <StickyNote className="w-6 h-6 text-primary" />
            All Notes
          </h1>
          <p className="text-muted text-sm mt-1">
            {filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn-primary gap-2" onClick={handleCreateNote}>
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      {filteredNotes.length === 0 ? (
        <EmptyState onCreateNote={handleCreateNote} />
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {filteredNotes.map((note) => {
              let tags: string[] = [];
              try {
                tags = JSON.parse(note.tags || '[]');
              } catch {
                tags = [];
              }

              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="glass group p-3.5 rounded-xl border border-white/8 hover:border-primary/40 flex items-center justify-between gap-4 cursor-pointer transition-all hover:bg-white/5"
                  onClick={() => noteWindowApi.show(note.id)}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Color dot */}
                    <span
                      className="w-4 h-4 rounded-full flex-shrink-0 shadow-sm border border-black/10"
                      style={{ backgroundColor: note.color }}
                    />

                    {/* Title & Preview */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm truncate text-white">
                          {note.title || 'Untitled Note'}
                        </span>
                        {note.note_type === 'checklist' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/20 text-primary flex items-center gap-1 font-medium">
                            <CheckSquare className="w-2.5 h-2.5" />
                            Task
                          </span>
                        )}
                        {note.reminder_at && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 flex items-center gap-1 font-medium">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(note.reminder_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted truncate mt-0.5">
                        {note.content.replace(/<[^>]+>/g, '').trim() || 'No additional content'}
                      </p>
                    </div>

                    {/* Tags */}
                    {tags.length > 0 && (
                      <div className="hidden sm:flex items-center gap-1.5 flex-shrink-0">
                        {tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-full text-[10px] bg-white/10 text-white/70"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions & date */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs text-muted hidden md:inline">
                      {new Date(note.updated_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        className="p-1.5 rounded-lg text-muted hover:text-white hover:bg-white/10 transition-colors"
                        title="Open on Desktop"
                        onClick={(e) => {
                          e.stopPropagation();
                          noteWindowApi.show(note.id);
                        }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded-lg text-muted hover:text-amber-400 hover:bg-amber-500/10 transition-colors"
                        title="Archive Note"
                        onClick={(e) => handleArchive(e, note)}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        title="Move to Trash"
                        onClick={(e) => handleDelete(e, note)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 auto-rows-min">
          <AnimatePresence mode="popLayout">
            {filteredNotes.map((note) => (
              <NoteCard key={note.id} note={note} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function EmptyState({ onCreateNote }: { onCreateNote: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 flex flex-col items-center justify-center text-center py-20"
    >
      <div className="w-20 h-20 rounded-3xl bg-note-yellow shadow-note flex items-center justify-center text-4xl mb-6 animate-float">
        📝
      </div>
      <h2 className="text-xl font-display font-semibold mb-2">No notes match your filters</h2>
      <p className="text-muted text-sm mb-6 max-w-xs">
        Try clearing your search query or color filters, or create a brand new sticky note.
      </p>
      <button className="btn-primary gap-2" onClick={onCreateNote}>
        <Plus className="w-4 h-4" />
        Create a note
      </button>
    </motion.div>
  );
}
