import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Eye, EyeOff, LocateFixed, Plus } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi, noteWindowApi } from '../../lib/electron';
import toast from 'react-hot-toast';

export function DesktopView() {
  const notes = useNotesStore((s) => s.notes.filter((n) => !n.is_deleted && !n.is_archived));
  const addNote = useNotesStore((s) => s.addNote);

  const visibleNotes = notes.filter((n) => n.placement?.is_visible !== 0);
  const hiddenNotes = notes.filter((n) => n.placement?.is_visible === 0);

  const handleCreateNote = async () => {
    const note = await notesApi.create({});
    if (note) {
      addNote(note);
      toast.success('Note placed on your desktop!');
    }
  };

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Monitor className="w-6 h-6 text-primary" />
            My Desktop
          </h1>
          <p className="text-muted text-sm mt-1">
            {visibleNotes.length} visible · {hiddenNotes.length} hidden
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn-ghost gap-2 text-sm"
            onClick={() => notesApi.recoverPositions().then(() => toast.success('Positions recovered'))}
          >
            <LocateFixed className="w-4 h-4" />
            Find notes
          </button>
          <button
            className="btn-ghost gap-2 text-sm"
            onClick={() => notesApi.showAll().then(() => toast.success('All notes shown'))}
          >
            <Eye className="w-4 h-4" />
            Show all
          </button>
          <button
            className="btn-ghost gap-2 text-sm"
            onClick={() => notesApi.hideAll().then(() => toast.success('All notes hidden'))}
          >
            <EyeOff className="w-4 h-4" />
            Hide all
          </button>
          <button className="btn-primary gap-2" onClick={handleCreateNote}>
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>
      </div>

      {/* Desktop preview */}
      <div className="glass rounded-2xl p-4 mb-6 relative overflow-hidden" style={{ minHeight: 200 }}>
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(124,106,247,0.3) 0%, transparent 70%)'
        }} />
        <p className="text-xs text-muted mb-4 font-medium">DESKTOP OVERVIEW</p>
        <div className="flex flex-wrap gap-2">
          {notes.length === 0 ? (
            <p className="text-muted text-sm">No notes on your desktop yet.</p>
          ) : (
            notes.map((note) => (
              <motion.div
                key={note.id}
                className="relative w-16 h-16 rounded-xl flex items-center justify-center text-xs cursor-pointer shadow-md transition-all hover:scale-105"
                style={{ backgroundColor: note.color }}
                onClick={() => noteWindowApi.show(note.id)}
                title={note.title || note.content.slice(0, 30) || 'Note'}
                whileHover={{ scale: 1.1 }}
              >
                <span className="text-lg">
                  {note.note_type === 'checklist' ? '☑' : note.note_type === 'drawing' ? '🎨' : '📝'}
                </span>
                {note.placement?.is_visible === 0 && (
                  <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center">
                    <EyeOff className="w-3 h-3 text-white" />
                  </div>
                )}
                {note.placement?.is_pinned === 1 && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full" />
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Visible notes */}
      {visibleNotes.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-medium text-muted mb-3 flex items-center gap-2">
            <Eye className="w-3.5 h-3.5" />
            VISIBLE ON DESKTOP ({visibleNotes.length})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            <AnimatePresence mode="popLayout">
              {visibleNotes.map((note) => (
                <NoteCard key={note.id} note={note} compact />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Hidden notes */}
      {hiddenNotes.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted mb-3 flex items-center gap-2">
            <EyeOff className="w-3.5 h-3.5" />
            HIDDEN ({hiddenNotes.length})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 opacity-60">
            <AnimatePresence mode="popLayout">
              {hiddenNotes.map((note) => (
                <NoteCard key={note.id} note={note} compact />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {notes.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4 animate-float">🖥️</div>
          <h2 className="text-xl font-display font-semibold mb-2">Your desktop is clear</h2>
          <p className="text-muted text-sm mb-6 max-w-xs">
            Create a note and it will appear right on your desktop wallpaper.
          </p>
          <button className="btn-primary gap-2" onClick={handleCreateNote}>
            <Plus className="w-4 h-4" />
            Place my first note
          </button>
        </motion.div>
      )}
    </div>
  );
}
