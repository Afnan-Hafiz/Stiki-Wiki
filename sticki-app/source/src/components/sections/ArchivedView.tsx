import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Archive, RotateCcw, Trash2 } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi } from '../../lib/electron';
import toast from 'react-hot-toast';

export function ArchivedView() {
  const rawNotes = useNotesStore((s) => s.notes);
  const removeNote = useNotesStore((s) => s.removeNote);

  const archivedNotes = useMemo(() => {
    return (Array.isArray(rawNotes) ? rawNotes : []).filter(
      (n) => n && n.is_archived && !n.is_deleted
    );
  }, [rawNotes]);

  const handleDeleteAll = async () => {
    if (!confirm(`Permanently delete ${archivedNotes.length} archived notes?`)) return;
    for (const note of archivedNotes) {
      await notesApi.delete(note.id);
      removeNote(note.id);
    }
    toast.success('Archived notes deleted');
  };

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Archive className="w-6 h-6 text-primary" />
            Archived
          </h1>
          <p className="text-muted text-sm mt-1">{archivedNotes.length} archived note{archivedNotes.length !== 1 ? 's' : ''}</p>
        </div>
        {archivedNotes.length > 0 && (
          <button className="btn-danger gap-2" onClick={handleDeleteAll}>
            <Trash2 className="w-4 h-4" />
            Delete All
          </button>
        )}
      </div>

      {archivedNotes.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4">📦</div>
          <h2 className="text-xl font-display font-semibold mb-2">Nothing archived</h2>
          <p className="text-muted text-sm max-w-xs">
            Archived notes are stored here and removed from your desktop.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 opacity-80">
          <AnimatePresence mode="popLayout">
            {archivedNotes.map((note) => (
              <NoteCard key={note.id} note={note} compact />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
