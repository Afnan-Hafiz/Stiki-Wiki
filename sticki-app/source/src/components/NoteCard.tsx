import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Eye, EyeOff, Pin, PinOff, Trash2, Archive, Copy,
  CheckSquare, PenLine, Image, Share2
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
  const textColor = getNoteTextColor(note.color);
  const placement = note.placement;
  const items = note.checklist_items || [];
  const completedCount = items.filter((i) => i.is_completed).length;
  const isVisible = placement?.is_visible !== 0;
  const isPinned = placement?.is_pinned === 1;

  const preview = note.content.slice(0, compact ? 80 : 150);
  const updatedAt = formatDistanceToNow(new Date(note.updated_at), { addSuffix: true });

  const handleShow = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await noteWindowApi.show(note.id);
    toast.success('Note shown on desktop');
  }, [note.id]);

  const handleHide = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await noteWindowApi.hide(note.id);
    toast.success('Note hidden');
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
    if (!confirm('Delete this note permanently?')) return;
    await notesApi.delete(note.id);
    removeNote(note.id);
    toast.success('Note deleted');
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

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="group relative rounded-note cursor-pointer overflow-hidden"
      style={{
        backgroundColor: note.color,
        boxShadow: '0 4px 16px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.08)',
      }}
      onClick={handleFocus}
    >
      {/* Top highlight */}
      <div className="absolute top-0 left-0 right-0 h-px bg-white/40 pointer-events-none" />

      {/* Shared indicator */}
      {!note.is_private && (
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-400" title="Shared" />
      )}

      {/* Content */}
      <div className={clsx('p-3', compact ? 'pb-2' : 'pb-3')}>
        {/* Title */}
        {note.title && (
          <p className="text-sm font-semibold mb-1 truncate" style={{ color: textColor }}>
            {note.title}
          </p>
        )}

        {/* Content preview */}
        {note.note_type === 'text' && preview && (
          <p
            className="text-xs leading-relaxed whitespace-pre-wrap opacity-80 line-clamp-3"
            style={{ color: textColor }}
          >
            {preview}
            {note.content.length > (compact ? 80 : 150) && '...'}
          </p>
        )}

        {/* Checklist preview */}
        {note.note_type === 'checklist' && items.length > 0 && (
          <div className="space-y-0.5">
            {items.slice(0, compact ? 2 : 4).map((item) => (
              <div key={item.id} className="flex items-center gap-1.5 text-xs" style={{ color: textColor }}>
                <div
                  className={clsx(
                    'w-3 h-3 rounded border flex-shrink-0',
                    item.is_completed ? 'border-current bg-current/40' : 'border-current/40'
                  )}
                />
                <span className={clsx('truncate', item.is_completed && 'line-through opacity-50')}>
                  {item.text}
                </span>
              </div>
            ))}
            {items.length > (compact ? 2 : 4) && (
              <p className="text-xs opacity-50" style={{ color: textColor }}>
                +{items.length - (compact ? 2 : 4)} more
              </p>
            )}
            <p className="text-xs opacity-50 mt-1" style={{ color: textColor }}>
              {completedCount}/{items.length} done
            </p>
          </div>
        )}

        {/* Drawing indicator */}
        {note.note_type === 'drawing' && (
          <div className="flex items-center gap-1 text-xs opacity-60" style={{ color: textColor }}>
            <PenLine className="w-3 h-3" />
            <span>Drawing</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 pb-2 flex items-center justify-between" style={{ color: textColor }}>
        <span className="text-xs opacity-40">{updatedAt}</span>
        <div className="flex items-center gap-0.5">
          {/* Sync dot */}
          <div className={clsx(
            'w-1.5 h-1.5 rounded-full',
            note.sync_status === 'synced' ? 'bg-green-500' :
            note.sync_status === 'pending' ? 'bg-blue-400 animate-pulse' :
            note.sync_status === 'conflict' ? 'bg-red-400' : 'bg-yellow-400'
          )} title={`Sync: ${note.sync_status}`} />
        </div>
      </div>

      {/* Hover actions */}
      <div
        className="absolute inset-x-0 bottom-0 flex items-center justify-between px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200"
        style={{ background: `linear-gradient(transparent, ${note.color})` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-0.5">
          <button
            onClick={isVisible ? handleHide : handleShow}
            className="p-1 rounded hover:bg-black/10 transition-colors"
            title={isVisible ? 'Hide from desktop' : 'Show on desktop'}
            aria-label={isVisible ? 'Hide note' : 'Show note'}
          >
            {isVisible
              ? <Eye className="w-3 h-3 opacity-60" style={{ color: textColor }} />
              : <EyeOff className="w-3 h-3 opacity-40" style={{ color: textColor }} />
            }
          </button>
          <button
            onClick={handlePin}
            className="p-1 rounded hover:bg-black/10 transition-colors"
            title={isPinned ? 'Unpin' : 'Pin on top'}
            aria-label={isPinned ? 'Unpin note' : 'Pin note'}
          >
            {isPinned
              ? <Pin className="w-3 h-3" style={{ color: textColor }} />
              : <PinOff className="w-3 h-3 opacity-40" style={{ color: textColor }} />
            }
          </button>
          <button
            onClick={handleDuplicate}
            className="p-1 rounded hover:bg-black/10 transition-colors"
            title="Duplicate"
            aria-label="Duplicate note"
          >
            <Copy className="w-3 h-3 opacity-40 hover:opacity-80" style={{ color: textColor }} />
          </button>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={handleArchive}
            className="p-1 rounded hover:bg-black/10 transition-colors"
            title="Archive"
            aria-label="Archive note"
          >
            <Archive className="w-3 h-3 opacity-40 hover:opacity-80" style={{ color: textColor }} />
          </button>
          <button
            onClick={handleDelete}
            className="p-1 rounded hover:bg-red-500/20 transition-colors"
            title="Delete"
            aria-label="Delete note"
          >
            <Trash2 className="w-3 h-3 opacity-40 hover:opacity-80 text-red-600" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
