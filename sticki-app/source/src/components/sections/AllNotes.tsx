import { motion, AnimatePresence } from 'framer-motion';
import { Plus, StickyNote } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi } from '../../lib/electron';
import toast from 'react-hot-toast';

export function AllNotes() {
  const { loadNotes, addNote } = useNotesStore();
  const filteredNotes = useNotesStore((s) => s.getFilteredNotes());

  const handleCreateNote = async () => {
    const note = await notesApi.create({});
    if (note) {
      addNote(note);
      toast.success('Note created on your desktop!');
    }
  };

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold">All Notes</h1>
          <p className="text-muted text-sm mt-1">{filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary gap-2" onClick={handleCreateNote}>
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      {filteredNotes.length === 0 ? (
        <EmptyState onCreateNote={handleCreateNote} />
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
      <h2 className="text-xl font-display font-semibold mb-2">No notes yet</h2>
      <p className="text-muted text-sm mb-6 max-w-xs">
        Create your first sticky note! It will appear right on your desktop.
      </p>
      <button className="btn-primary gap-2" onClick={onCreateNote}>
        <Plus className="w-4 h-4" />
        Create my first note
      </button>
    </motion.div>
  );
}
