import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, RotateCcw, AlertTriangle, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { getNoteTextColor } from '../../types';
import toast from 'react-hot-toast';

export function TrashView() {
  const { trashNotes, loadTrash, restoreNote, deletePermanently, emptyTrash } = useNotesStore();

  useEffect(() => {
    loadTrash();
  }, [loadTrash]);

  const handleRestore = async (id: string) => {
    await restoreNote(id);
    toast.success('Note restored to your notes!');
  };

  const handleDeletePermanently = async (id: string) => {
    if (confirm('Permanently delete this note? This action cannot be undone.')) {
      await deletePermanently(id);
      toast.success('Note permanently deleted.');
    }
  };

  const handleEmptyTrash = async () => {
    if (confirm('Are you sure you want to permanently delete all notes in Trash? This cannot be undone.')) {
      await emptyTrash();
      toast.success('Trash emptied.');
    }
  };

  // Calculate days remaining (30 days retention)
  const getDaysRemaining = (deletedAt?: string | null) => {
    if (!deletedAt) return 30;
    const deletedTime = new Date(deletedAt).getTime();
    const expiryTime = deletedTime + 30 * 24 * 60 * 60 * 1000;
    const diffDays = Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2.5">
            <Trash2 className="w-6 h-6 text-red-400" />
            Trash
          </h1>
          <p className="text-muted text-sm mt-1">
            Notes in Trash are automatically deleted forever after 30 days.
          </p>
        </div>

        {trashNotes.length > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="btn bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs px-3.5 py-2 rounded-xl flex items-center gap-2 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Empty Trash
          </button>
        )}
      </div>

      {/* Info notice */}
      <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-xs text-amber-200/90 flex-shrink-0">
        <Clock className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-300">30-Day Retention Policy</p>
          <p className="text-muted-light mt-0.5">
            Deleted notes are preserved for 30 days before being automatically purged from local storage and cloud database. You can restore them anytime before expiration.
          </p>
        </div>
      </div>

      {/* Content */}
      {trashNotes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-white/10 rounded-2xl">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
            <Trash2 className="w-7 h-7 text-muted" />
          </div>
          <h3 className="text-base font-semibold">Trash is empty</h3>
          <p className="text-muted text-xs max-w-sm mt-1">
            When you delete notes from your workspace, they will appear here for 30 days before permanent deletion.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-6">
          <AnimatePresence>
            {trashNotes.map((note) => {
              const daysLeft = getDaysRemaining(note.deleted_at);
              const textColor = getNoteTextColor(note.color);
              const preview = note.content ? note.content.replace(/<[^>]*>/g, ' ').slice(0, 120) : '';

              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative group pt-2 flex flex-col"
                >
                  {/* Miniature tape strip */}
                  <div
                    className="absolute top-0 left-4 w-12 h-4 rounded-[2px] pointer-events-none z-10 opacity-70"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(240,235,245,0.5) 50%, rgba(255,255,255,0.65) 100%)',
                      transform: 'rotate(-15deg)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    }}
                  />

                  {/* Paper note preview */}
                  <div
                    className="sticky-note note-card-ruled p-4 flex flex-col justify-between flex-1 rounded-xl shadow-md min-h-[170px]"
                    style={{
                      backgroundColor: note.color,
                      color: textColor,
                    }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1 mb-2">
                        <h4 className="font-semibold text-sm truncate flex-1">
                          {note.title || 'Untitled Note'}
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-800">
                          {daysLeft === 0 ? 'Purging today' : `${daysLeft}d left`}
                        </span>
                      </div>

                      {preview && (
                        <p className="text-xs opacity-75 line-clamp-3 leading-relaxed">
                          {preview}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 mt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: `${textColor}20` }}>
                      <span className="text-[11px] opacity-60">
                        {note.deleted_at ? new Date(note.deleted_at).toLocaleDateString() : 'Recently'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleRestore(note.id)}
                          className="px-2.5 py-1 rounded-lg bg-black/10 hover:bg-black/20 text-xs font-medium flex items-center gap-1 transition-colors"
                          title="Restore note to active workspace"
                        >
                          <RotateCcw className="w-3 h-3" /> Restore
                        </button>
                        <button
                          onClick={() => handleDeletePermanently(note.id)}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-800 transition-colors"
                          title="Delete permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
