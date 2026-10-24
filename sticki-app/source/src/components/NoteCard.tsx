import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Eye, EyeOff, Pin, PinOff, Trash2, Archive, Copy,
  CheckSquare, PenLine, Image, Clock, Share2
} from 'lucide-react';
import clsx from 'clsx';
import type { Note } from '../types';
import { getNoteTextColor } from '../types';
import { notesApi, noteWindowApi } from '../lib/electron';
import { useNotesStore } from '../store/notesStore';
import toast from 'react-hot-toast';

interface NoteCardProps {
  note: Note;
  compact?: boolean;
}

export function NoteCard({ note, compact = false }: NoteCardProps) {
  const { updateNote, removeNote } = useNotesStore();
  const textColor = getNoteTextColor(note.color || '#FFF3A3');
  const placement = note.placement;
  const items = Array.isArray(note.checklist_items) ? note.checklist_items : [];
  const completedCount = items.filter((i) => i.is_completed).length;
  const isVisible = placement?.is_visible !== 0;
  const isPinned = placement?.is_pinned === 1;

  // Clean html tags for preview
  const plainContent = note.content ? String(note.content).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const preview = plainContent.slice(0, compact ? 80 : 160);

  let updatedAt = '';
  try {
    const d = new Date(note.updated_at);
    if (!isNaN(d.getTime())) {
      updatedAt = formatDistanceToNow(d, { addSuffix: true });
    } else {
      updatedAt = 'recently';
    }
  } catch {
    updatedAt = 'recently';
  }

  const handleShow = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await noteWindowApi.show(note.id);
    toast.success('Note placed on desktop');
  }, [note.id]);

  const handleHide = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await noteWindowApi.hide(note.id);
    toast.success('Note hidden from desktop');
  }, [note.id]);

  const handleFocus = useCallback(async () => {
    await noteWindowApi.show(note.id);
  }, [note.id]);

  const handlePin = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const newPinned = !isPinned;
    await noteWindowApi.pin(note.id, newPinned);
    updateNote(note.id, { placement: { ...placement!, is_pinned: newPinned ? 1 : 0 } });
    toast.success(newPinned ? 'Note pinned' : 'Note unpinned');
  }, [note.id, isPinned, placement, updateNote]);

  const handleDelete = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await notesApi.delete(note.id);
    removeNote(note.id);
    toast.success('Moved to Trash (recoverable for 30 days)');
  }, [note.id, removeNote]);

  const handleArchive = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await notesApi.archive(note.id);
    removeNote(note.id);
    toast.success('Note archived');
  }, [note.id, removeNote]);

  const handleDuplicate = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const copy = await notesApi.duplicate(note.id);
    if (copy) {
      useNotesStore.getState().addNote(copy);
      toast.success('Note duplicated');
    }
  }, [note.id]);

  const fontClass =
    note.font_family === 'handwriting'
      ? 'font-handwriting text-base tracking-wide'
      : note.font_family === 'mono'
      ? 'font-mono-note text-xs'
      : 'font-sans-note text-sm';

  const isDarkNote = textColor === '#F4F4F5' || textColor.toLowerCase() === '#ffe500' || textColor.toLowerCase() === '#93c5fd' || textColor.toLowerCase() === '#86efac' || textColor.toLowerCase() === '#e9d5ff';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className="group relative cursor-pointer pt-3"
      onClick={handleFocus}
    >
      {/* ─── Miniature Translucent Tape ──────────────────────────────── */}
      <div
        className="absolute top-1 left-5 w-16 h-5 rounded-[2px] pointer-events-none z-20"
        style={{
          background: isDarkNote
            ? 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(180,180,190,0.1) 50%, rgba(255,255,255,0.18) 100%)'
            : 'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(240,235,245,0.52) 50%, rgba(255,255,255,0.72) 100%)',
          transform: 'rotate(-16deg)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
          borderLeft: isDarkNote ? '1px dashed rgba(255,255,255,0.25)' : '1px dashed rgba(255,255,255,0.5)',
          borderRight: isDarkNote ? '1px dashed rgba(255,255,255,0.25)' : '1px dashed rgba(255,255,255,0.5)',
        }}
      />

      {/* ─── Physical Paper Body ───────────────────────────────────────── */}
      <div
        className={clsx(
          'sticky-note relative p-4 flex flex-col justify-between transition-all',
          compact ? 'min-h-[140px]' : 'min-h-[180px]',
          isPinned && 'pinned'
        )}
        style={{
          backgroundColor: note.color,
          color: textColor,
          backgroundImage: isDarkNote
            ? 'repeating-linear-gradient(to bottom, transparent 0px, transparent 23px, rgba(255, 255, 255, 0.05) 23px, rgba(255, 255, 255, 0.05) 24px)'
            : 'repeating-linear-gradient(to bottom, transparent 0px, transparent 23px, rgba(180, 145, 30, 0.2) 23px, rgba(180, 145, 30, 0.2) 24px)',
        }}
      >
        {/* Top highlight bar */}
        <div className="absolute top-0 left-0 right-0 h-px bg-white/20 pointer-events-none" />

        {/* Header line: Title & Badges */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            {note.title ? (
              <h3 className={clsx('font-bold truncate leading-tight', note.font_family === 'handwriting' ? 'font-handwriting text-lg' : 'text-sm')}>
                {note.title}
              </h3>
            ) : (
              <span className="text-xs opacity-40 italic">Untitled Note</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {isPinned && (
              <span title="Pinned">
                <Pin className="w-3.5 h-3.5 opacity-75" />
              </span>
            )}
            {note.reminder_at && (
              <span className="flex items-center gap-1 text-[10px] font-semibold bg-amber-500/20 px-1.5 py-0.5 rounded-full" title={`Reminder: ${new Date(note.reminder_at).toLocaleString()}`}>
                <Clock className="w-2.5 h-2.5" />
              </span>
            )}
            {!note.is_private && (
              <span className="w-2 h-2 rounded-full bg-blue-500" title="Shared" />
            )}
          </div>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-hidden my-1">
          {note.note_type === 'text' && preview && (
            <p className={clsx('leading-relaxed opacity-85 line-clamp-4 select-none', fontClass)}>
              {preview}
              {plainContent.length > (compact ? 80 : 160) && '...'}
            </p>
          )}

          {note.note_type === 'checklist' && items.length > 0 && (
            <div className="space-y-1">
              {items.slice(0, compact ? 2 : 3).map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  <div
                    className={clsx(
                      'w-3 h-3 rounded-[3px] border-[1.5px] flex items-center justify-center flex-shrink-0',
                      item.is_completed ? 'border-current bg-current/30' : 'border-current/40'
                    )}
                  >
                    {item.is_completed ? '✓' : ''}
                  </div>
                  <span className={clsx('truncate', item.is_completed && 'line-through opacity-50')}>
                    {item.text}
                  </span>
                </div>
              ))}
              {items.length > (compact ? 2 : 3) && (
                <p className="text-[11px] opacity-55 font-medium mt-1">
                  +{items.length - (compact ? 2 : 3)} more tasks
                </p>
              )}
            </div>
          )}

          {note.note_type === 'drawing' && (
            <div className="h-16 flex items-center justify-center rounded bg-black/5 text-xs opacity-60">
              <PenLine className="w-4 h-4 mr-1.5" /> Sketch Drawing
            </div>
          )}
        </div>

        {/* Footer info & Hover Actions */}
        <div className="pt-2 mt-2 border-t flex items-center justify-between text-[11px] opacity-65" style={{ borderColor: `${textColor}20` }}>
          <span>{updatedAt}</span>

          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
            {isVisible ? (
              <button
                onClick={handleHide}
                title="Hide from Desktop"
                className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            ) : (
              <button
                onClick={handleShow}
                title="Show on Desktop"
                className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
              >
                <Eye className="w-3 h-3" />
              </button>
            )}

            <button
              onClick={handlePin}
              title={isPinned ? 'Unpin' : 'Pin Always on Top'}
              className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
            </button>

            <button
              onClick={handleDuplicate}
              title="Duplicate"
              className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              <Copy className="w-3 h-3" />
            </button>

            <button
              onClick={handleArchive}
              title="Archive"
              className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              <Archive className="w-3 h-3" />
            </button>

            <button
              onClick={handleDelete}
              title="Move to Trash"
              className="w-5 h-5 rounded flex items-center justify-center hover:bg-current/15 text-red-400 hover:text-red-300 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
