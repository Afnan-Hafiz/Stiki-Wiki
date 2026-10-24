import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Eye, EyeOff, LocateFixed, Plus, Sparkles, Layers } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi, noteWindowApi } from '../../lib/electron';
import toast from 'react-hot-toast';

export function DesktopView() {
  const rawNotes = useNotesStore((s) => s.notes);
  const filterColor = useNotesStore((s) => s.filterColor);
  const searchQuery = useNotesStore((s) => s.searchQuery);
  const addNote = useNotesStore((s) => s.addNote);

  const allNotes = Array.isArray(rawNotes)
    ? rawNotes.filter((n) => n && !n.is_deleted && !n.is_archived)
    : [];

  // Filter if search or color is applied
  const notes = allNotes.filter((n) => {
    if (filterColor && n.color !== filterColor) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const title = (n.title || '').toLowerCase();
      const content = (n.content || '').toLowerCase();
      const match =
        title.includes(q) ||
        content.includes(q) ||
        (Array.isArray(n.checklist_items) && n.checklist_items.some((i) => (i?.text || '').toLowerCase().includes(q)));
      if (!match) return false;
    }
    return true;
  });

  const visibleNotes = notes.filter((n) => n.placement?.is_visible !== 0);
  const hiddenNotes = notes.filter((n) => n.placement?.is_visible === 0);

  const handleCreateNote = async () => {
    try {
      const note = await notesApi.create({});
      if (note) {
        addNote(note);
        toast.success('Note placed on your desktop!');
      }
    } catch {
      toast.error('Failed to create note');
    }
  };

  const handleShowAll = () => {
    notesApi.showAll().then(() => toast.success('All desktop notes are now visible'));
  };

  const handleHideAll = () => {
    notesApi.hideAll().then(() => toast.success('All desktop notes are hidden'));
  };

  const handleRecover = () => {
    notesApi.recoverPositions().then(() => toast.success('Note positions recovered to current screen'));
  };

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* ─── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5 text-white tracking-tight">
            <Monitor className="w-6 h-6 text-[#FFE500]" />
            My Desktop
          </h1>
          <p className="text-zinc-400 text-xs mt-1 flex items-center gap-2">
            <span>{visibleNotes.length} visible on desktop</span>
            <span>·</span>
            <span>{hiddenNotes.length} hidden</span>
            {(filterColor || searchQuery) && (
              <span className="text-[#FFE500] font-medium">(filtered)</span>
            )}
          </p>
        </div>

        {/* Desktop Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            className="btn-ghost gap-1.5 text-xs"
            onClick={handleRecover}
            title="Bring off-screen notes back onto your primary monitor"
          >
            <LocateFixed className="w-3.5 h-3.5 text-zinc-400" />
            <span>Find notes</span>
          </button>
          <button
            className="btn-ghost gap-1.5 text-xs"
            onClick={handleShowAll}
            title="Make all notes visible on your desktop wallpaper"
          >
            <Eye className="w-3.5 h-3.5 text-zinc-400" />
            <span>Show all</span>
          </button>
          <button
            className="btn-ghost gap-1.5 text-xs"
            onClick={handleHideAll}
            title="Temporarily hide all notes from wallpaper"
          >
            <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
            <span>Hide all</span>
          </button>
          {notes.length > 0 && (
            <button className="btn-primary gap-1.5 text-xs" onClick={handleCreateNote}>
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Note</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── EMPTY STATE (when zero notes match) ────────────────────── */}
      {notes.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4"
        >
          <div className="w-20 h-20 rounded-3xl bg-[#141414] border border-[#27272A] flex items-center justify-center mb-5 shadow-2xl relative">
            <Monitor className="w-10 h-10 text-zinc-500" />
            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-lg bg-[#FFE500] text-black font-bold flex items-center justify-center text-xs shadow-md">
              📌
            </div>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            Your desktop is clear
          </h2>
          <p className="text-zinc-400 text-xs mb-6 max-w-sm leading-relaxed">
            Sticky notes stay right on your desktop wallpaper so your priorities, tasks, and quick thoughts are always within reach.
          </p>

          <button
            className="btn-primary gap-2 text-sm px-5 py-2.5 shadow-lg shadow-yellow-500/10"
            onClick={handleCreateNote}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Place my first note</span>
          </button>

          <div className="mt-8 flex items-center gap-2 text-[11px] text-zinc-500 bg-[#141414] border border-[#27272A] px-3 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-[#FFE500]" />
            <span>Shortcut: Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">Shift</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px]">N</kbd> anywhere</span>
          </div>
        </motion.div>
      ) : (
        <>
          {/* ─── Compact Quick Switcher Ribbon ───────────────────────── */}
          <div className="bg-[#121212] border border-[#27272A] rounded-2xl p-4 mb-6 flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold text-zinc-400 tracking-wider uppercase flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#FFE500]" />
                Desktop Quick Switcher
              </span>
              <span className="text-[11px] text-zinc-500">
                Click any note to reveal & focus on screen
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {notes.map((note) => (
                <motion.div
                  key={note.id}
                  className="relative w-16 h-16 rounded-xl flex flex-col items-center justify-center text-xs cursor-pointer shadow-md transition-all border border-black/15 group"
                  style={{ backgroundColor: note.color }}
                  onClick={() => noteWindowApi.show(note.id)}
                  title={note.title || (note.content ? note.content.replace(/<[^>]*>/g, '').slice(0, 40) : 'Note')}
                  whileHover={{ scale: 1.08, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <span className="text-base select-none">
                    {note.note_type === 'checklist' ? '☑️' : note.note_type === 'drawing' ? '🎨' : '📝'}
                  </span>
                  <span className="text-[9px] font-bold text-black/75 px-1 truncate max-w-full">
                    {note.title || 'Note'}
                  </span>
                  {note.placement?.is_visible === 0 && (
                    <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
                      <EyeOff className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  {note.placement?.is_pinned === 1 && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#FFE500] rounded-full border border-black/40 shadow-sm" />
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* ─── Visible Desktop Notes Grid ──────────────────────────── */}
          {visibleNotes.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xs font-bold text-zinc-400 tracking-wider uppercase mb-3 flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-[#FFE500]" />
                Visible On Desktop ({visibleNotes.length})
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

          {/* ─── Hidden Notes Grid ───────────────────────────────────── */}
          {hiddenNotes.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xs font-bold text-zinc-500 tracking-wider uppercase mb-3 flex items-center gap-2">
                <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                Hidden From Desktop ({hiddenNotes.length})
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 opacity-70 hover:opacity-100 transition-opacity">
                <AnimatePresence mode="popLayout">
                  {hiddenNotes.map((note) => (
                    <NoteCard key={note.id} note={note} compact />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
