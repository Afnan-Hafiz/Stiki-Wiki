import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  X, Minus, Pin, PinOff, Palette, Copy, Archive, Trash2,
  CheckSquare, PenLine, Image, MoreHorizontal, Eye, EyeOff
} from 'lucide-react';
import clsx from 'clsx';
import { notesApi, noteWindowApi, checklistApi, placementApi, eventsApi, getURLParams } from '../lib/electron';
import type { Note, NoteColor, ChecklistItem } from '../types';
import { NOTE_COLORS, getNoteTextColor } from '../types';
import { DrawingCanvas } from './DrawingCanvas';
import { NoteColorPicker } from './NoteColorPicker';
import toast from 'react-hot-toast';

// ─── Checklist component ──────────────────────────────────────────────────────
function ChecklistView({ note, textColor }: { note: Note; textColor: string }) {
  const [items, setItems] = useState<ChecklistItem[]>(note.checklist_items || []);
  const [newText, setNewText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const completedCount = items.filter((i) => i.is_completed).length;

  const handleToggle = useCallback(async (item: ChecklistItem) => {
    const newVal = item.is_completed ? 0 : 1;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_completed: newVal } : i))
    );
    await checklistApi.update(item.id, { is_completed: newVal });
    await notesApi.update(note.id, {});
  }, [note.id]);

  const handleAdd = useCallback(async () => {
    const text = newText.trim();
    if (!text) return;
    setNewText('');
    const created = await checklistApi.add(note.id, text);
    if (created) setItems((prev) => [...prev, created]);
  }, [newText, note.id]);

  const handleDelete = useCallback(async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    await checklistApi.delete(id);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAdd();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {items.length > 0 && (
        <div className="text-xs font-medium mb-2 opacity-60">
          {completedCount} of {items.length} done
        </div>
      )}
      <div className="flex-1 overflow-y-auto space-y-1 min-h-0 pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className={clsx('flex items-center gap-2 group', item.is_completed && 'opacity-60')}
          >
            <button
              className="w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all"
              style={{ borderColor: textColor }}
              onClick={() => handleToggle(item)}
              aria-label={item.is_completed ? 'Mark incomplete' : 'Mark complete'}
            >
              {item.is_completed && (
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 10 10">
                  <path d="M1.5 5l2.5 3L8.5 2" stroke={textColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            <span
              className={clsx('flex-1 text-sm', item.is_completed && 'line-through')}
              style={{ color: textColor }}
            >
              {item.text}
            </span>
            <button
              className="opacity-0 group-hover:opacity-50 hover:opacity-100 transition-opacity"
              onClick={() => handleDelete(item.id)}
              aria-label="Delete item"
            >
              <X className="w-3 h-3" style={{ color: textColor }} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1 mt-2 border-t pt-2" style={{ borderColor: `${textColor}20` }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Add item..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent outline-none text-sm placeholder:opacity-40"
          style={{ color: textColor }}
        />
        <button
          onClick={handleAdd}
          className="text-xs opacity-60 hover:opacity-100 transition-opacity"
          style={{ color: textColor }}
        >
          +
        </button>
      </div>
    </div>
  );
}

// ─── Main NoteWindow component ────────────────────────────────────────────────
export default function NoteWindow() {
  const params = getURLParams();
  const noteId = params.noteId;

  const [note, setNote] = useState<Note | null>(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [mode, setMode] = useState<'text' | 'checklist' | 'drawing'>('text');
  const [isEditing, setIsEditing] = useState(false);

  const saveTimer = useRef<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Load note on mount
  useEffect(() => {
    if (!noteId) return;
    notesApi.getById(noteId).then((n) => {
      if (n) {
        setNote(n);
        setContent(n.content);
        setTitle(n.title);
        setIsPinned(n.placement?.is_pinned === 1);
        if (n.note_type !== 'text') setMode(n.note_type as 'checklist' | 'drawing');
      }
    });
  }, [noteId]);

  // Listen for external color changes
  useEffect(() => {
    const handler = (color: string) => {
      setNote((prev) => prev ? { ...prev, color: color as NoteColor } : prev);
    };
    eventsApi.on('note:colorChanged', handler as never);
    return () => eventsApi.off('note:colorChanged', handler as never);
  }, []);

  // Debounced auto-save
  const scheduleAutoSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      if (!noteId || !note) return;
      await notesApi.update(noteId, { content, title });
    }, 600);
  }, [noteId, note, content, title]);

  // Save on unmount
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (noteId && note) {
        notesApi.update(noteId, { content, title }).catch(() => {});
      }
    };
  }, [noteId, note, content, title]);

  const handleContentChange = () => {
    if (!contentRef.current) return;
    const newContent = contentRef.current.innerText;
    setContent(newContent);
    scheduleAutoSave();
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    scheduleAutoSave();
  };

  const handlePin = async () => {
    if (!noteId) return;
    const newPinned = !isPinned;
    setIsPinned(newPinned);
    await noteWindowApi.pin(noteId, newPinned);
  };

  const handleColorChange = async (color: NoteColor) => {
    if (!noteId) return;
    setNote((prev) => prev ? { ...prev, color } : prev);
    await noteWindowApi.setColor(noteId, color);
    setShowColorPicker(false);
  };

  const handleClose = () => noteWindowApi.close();
  const handleMinimize = () => noteWindowApi.minimize();

  const handleDelete = async () => {
    if (!noteId) return;
    if (confirm('Delete this note?')) {
      await notesApi.delete(noteId);
      noteWindowApi.close();
    }
  };

  const handleArchive = async () => {
    if (!noteId) return;
    await notesApi.archive(noteId);
    noteWindowApi.close();
  };

  const handleDuplicate = async () => {
    if (!noteId) return;
    await notesApi.duplicate(noteId);
    toast.success('Note duplicated!');
  };

  const handleModeChange = async (newMode: 'text' | 'checklist' | 'drawing') => {
    setMode(newMode);
    if (!noteId) return;
    await notesApi.update(noteId, { note_type: newMode });
    setNote((prev) => prev ? { ...prev, note_type: newMode } : prev);
  };

  const handleImagePaste = useCallback(async (e: ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((i) => i.type.startsWith('image/'));
    if (!imageItem || !noteId) return;
    e.preventDefault();
    const blob = imageItem.getAsFile();
    if (!blob) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const current = note ? JSON.parse(note.attachments || '[]') : [];
      const updated = [...current, { id: crypto.randomUUID(), data_url: dataUrl, mime_type: blob.type }];
      await notesApi.update(noteId, { attachments: JSON.stringify(updated) });
      setNote((prev) => prev ? { ...prev, attachments: JSON.stringify(updated) } : prev);
    };
    reader.readAsDataURL(blob);
  }, [noteId, note]);

  useEffect(() => {
    document.addEventListener('paste', handleImagePaste);
    return () => document.removeEventListener('paste', handleImagePaste);
  }, [handleImagePaste]);

  if (!note) {
    return (
      <div className="note-window flex items-center justify-center bg-note-yellow">
        <div className="animate-spin w-5 h-5 border-2 border-black/20 border-t-black/60 rounded-full" />
      </div>
    );
  }

  const bgColor = note.color;
  const textColor = getNoteTextColor(note.color);
  const attachments = JSON.parse(note.attachments || '[]');

  return (
    <div
      className="note-window sticky-note flex flex-col"
      style={{ backgroundColor: bgColor, color: textColor }}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => { setShowActions(false); setShowColorPicker(false); }}
    >
      {/* Header — drag handle */}
      <div
        className="drag-handle flex items-center justify-between px-2 pt-2 pb-1 flex-shrink-0"
        style={{ cursor: 'grab' }}
      >
        {/* Pin indicator */}
        <div className="flex items-center gap-1">
          {isPinned && <Pin className="w-3 h-3 opacity-60" style={{ color: textColor }} />}
        </div>

        {/* Mode switcher */}
        <div className="flex items-center gap-0.5 no-drag">
          {(['text', 'checklist', 'drawing'] as const).map((m) => {
            const icons = { text: PenLine, checklist: CheckSquare, drawing: PenLine };
            const labels = { text: 'Text', checklist: 'Checklist', drawing: 'Draw' };
            const Icon = m === 'text' ? PenLine : m === 'checklist' ? CheckSquare : PenLine;
            return (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                title={labels[m]}
                aria-label={`Switch to ${labels[m]} mode`}
                className={clsx(
                  'w-5 h-5 rounded flex items-center justify-center transition-all',
                  mode === m ? 'opacity-100 bg-black/10' : 'opacity-30 hover:opacity-60'
                )}
              >
                <Icon className="w-3 h-3" style={{ color: textColor }} />
              </button>
            );
          })}
        </div>

        {/* Window controls */}
        <div className="flex items-center gap-1 no-drag">
          <button
            onClick={handlePin}
            className="w-5 h-5 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label={isPinned ? 'Unpin note' : 'Pin note'}
            title={isPinned ? 'Unpin' : 'Pin always on top'}
          >
            {isPinned ? <PinOff className="w-3 h-3" style={{ color: textColor }} /> : <Pin className="w-3 h-3" style={{ color: textColor }} />}
          </button>
          <button
            onClick={handleMinimize}
            className="w-5 h-5 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="Minimize"
          >
            <Minus className="w-3 h-3" style={{ color: textColor }} />
          </button>
          <button
            onClick={handleClose}
            className="w-5 h-5 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="Close"
          >
            <X className="w-3 h-3" style={{ color: textColor }} />
          </button>
        </div>
      </div>

      {/* Title */}
      <div className="px-3 pb-1 flex-shrink-0 no-drag">
        <input
          type="text"
          placeholder="Title..."
          value={title}
          onChange={handleTitleChange}
          className="w-full bg-transparent outline-none text-sm font-semibold placeholder:opacity-40"
          style={{ color: textColor }}
          aria-label="Note title"
        />
      </div>

      {/* Content area */}
      <div className="flex-1 px-3 pb-2 overflow-hidden no-drag">
        {mode === 'text' && (
          <div className="h-full flex flex-col">
            <div
              ref={contentRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleContentChange}
              onFocus={() => setIsEditing(true)}
              onBlur={() => setIsEditing(false)}
              className="flex-1 outline-none text-sm leading-relaxed note-content overflow-y-auto"
              style={{ color: textColor, minHeight: '60px' }}
              data-placeholder="Write something..."
              aria-label="Note content"
              dangerouslySetInnerHTML={{ __html: content }}
            />
            {/* Attachments */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t" style={{ borderColor: `${textColor}20` }}>
                {attachments.map((att: { id: string; data_url?: string; mime_type: string }) => (
                  att.data_url && att.mime_type.startsWith('image/') && (
                    <img
                      key={att.id}
                      src={att.data_url}
                      alt="attachment"
                      className="w-16 h-16 object-cover rounded-lg cursor-pointer"
                      onClick={() => window.open(att.data_url)}
                    />
                  )
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'checklist' && (
          <ChecklistView note={note} textColor={textColor} />
        )}

        {mode === 'drawing' && (
          <DrawingCanvas noteId={note.id} drawingData={note.drawing_data} color={textColor} />
        )}
      </div>

      {/* Footer toolbar */}
      <motion.div
        className="flex items-center justify-between px-2 pb-1.5 flex-shrink-0 no-drag"
        initial={false}
        animate={{ opacity: showActions ? 1 : 0 }}
        transition={{ duration: 0.15 }}
      >
        <div className="flex items-center gap-0.5 relative">
          {/* Color picker */}
          <button
            onClick={() => setShowColorPicker((v) => !v)}
            className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
            style={{ backgroundColor: bgColor, borderColor: `${textColor}40` }}
            aria-label="Change color"
            title="Change color"
          />
          {showColorPicker && (
            <div className="absolute bottom-8 left-0 z-50">
              <NoteColorPicker currentColor={note.color} onSelect={handleColorChange} />
            </div>
          )}

          {/* More actions */}
          <button
            onClick={() => setShowActions((v) => !v)}
            className="w-6 h-6 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="More actions"
          >
            <MoreHorizontal className="w-3.5 h-3.5" style={{ color: textColor }} />
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={handleDuplicate}
            className="w-6 h-6 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="Duplicate note"
            title="Duplicate"
          >
            <Copy className="w-3.5 h-3.5" style={{ color: textColor }} />
          </button>
          <button
            onClick={handleArchive}
            className="w-6 h-6 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="Archive note"
            title="Archive"
          >
            <Archive className="w-3.5 h-3.5" style={{ color: textColor }} />
          </button>
          <button
            onClick={handleDelete}
            className="w-6 h-6 rounded flex items-center justify-center opacity-40 hover:opacity-80 transition-opacity"
            aria-label="Delete note"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" style={{ color: textColor }} />
          </button>
        </div>
      </motion.div>

      {/* Pin indicator border */}
      {isPinned && (
        <div
          className="absolute inset-0 rounded-note pointer-events-none"
          style={{ boxShadow: `0 0 0 2px rgba(124,106,247,0.5), 0 16px 48px rgba(124,106,247,0.2)` }}
        />
      )}
    </div>
  );
}
