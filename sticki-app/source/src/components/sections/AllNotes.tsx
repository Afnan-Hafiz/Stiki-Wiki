import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, StickyNote, Calendar, Tag, ExternalLink, Archive, Trash2, Clock, CheckSquare, PenTool, ChevronDown } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { NoteCard } from '../NoteCard';
import { notesApi, noteWindowApi } from '../../lib/electron';
import toast from 'react-hot-toast';
import type { Note, NoteType } from '../../types';

export function AllNotes() {
  const { addNote, removeNote, updateNote, viewMode } = useNotesStore();
  const rawNotes = useNotesStore((s) => s.notes);
  const searchQuery = useNotesStore((s) => s.searchQuery);
  const filterTag = useNotesStore((s) => s.filterTag);
  const sortBy = useNotesStore((s) => s.sortBy);

  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const typeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target as Node)) {
        setShowTypeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredNotes = useMemo(() => {
    let list = (Array.isArray(rawNotes) ? rawNotes : []).filter((n) => n && !n.is_deleted && !n.is_archived);
    if (filterTag) {
      list = list.filter((n) => {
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
      list = list.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(q) ||
          (n.content || '').toLowerCase().includes(q) ||
          n.checklist_items?.some((i) => (i?.text || '').toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => {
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
  }, [rawNotes, searchQuery, filterTag, sortBy]);

  const handleCreateNote = async (type: NoteType = 'text') => {
    setShowTypeMenu(false);
    try {
      const note = await notesApi.create({ note_type: type });
      if (note) {
        addNote(note);
        await noteWindowApi.show(note.id);
        const typeLabel = type === 'checklist' ? 'Checklist' : type === 'drawing' ? 'Sketch note' : 'Sticky note';
        toast.success(`${typeLabel} placed on your desktop!`);
      }
    } catch {
      toast.error('Failed to create note');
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
        
        {/* New Note with Type Selector */}
        <div className="relative" ref={typeMenuRef}>
          <div className="flex items-center rounded-xl overflow-hidden shadow-sm">
            <button className="btn-primary gap-2 rounded-r-none pr-3" onClick={() => handleCreateNote('text')}>
              <Plus className="w-4 h-4 stroke-[2.5]" />
              New Note
            </button>
            <button
              className="bg-[#FFE500] hover:bg-[#F2D900] text-black px-2 py-2.5 border-l border-black/10 transition-colors"
              onClick={() => setShowTypeMenu(!showTypeMenu)}
              title="Select Note Type"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {showTypeMenu && (
            <div className="absolute right-0 top-11 z-50 p-1.5 bg-[#181818] border border-[#27272A] rounded-xl shadow-2xl w-48 text-xs space-y-1">
              <button
                onClick={() => handleCreateNote('text')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
              >
                <StickyNote className="w-4 h-4 text-[#FFE500]" />
                <div>
                  <div className="font-semibold text-white">Text Note</div>
                  <div className="text-[10px] text-zinc-400">Jot thoughts & format text</div>
                </div>
              </button>
              <button
                onClick={() => handleCreateNote('checklist')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
              >
                <CheckSquare className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="font-semibold text-white">Checklist / Tasks</div>
                  <div className="text-[10px] text-zinc-400">To-do list with checkmarks</div>
                </div>
              </button>
              <button
                onClick={() => handleCreateNote('drawing')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
              >
                <PenTool className="w-4 h-4 text-purple-400" />
                <div>
                  <div className="font-semibold text-white">Sketch / Drawing</div>
                  <div className="text-[10px] text-zinc-400">Freehand doodle canvas</div>
                </div>
              </button>
            </div>
          )}
        </div>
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
