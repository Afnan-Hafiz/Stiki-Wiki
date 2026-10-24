import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Minus, Pin, PinOff, Palette, Copy, Archive, Trash2,
  CheckSquare, PenLine, Image, MoreHorizontal, Bell,
  Bold, Italic, Underline, List, Type, Check, Clock,
  Calendar, RotateCw, Sparkles
} from 'lucide-react';
import clsx from 'clsx';
import {
  notesApi, noteWindowApi, checklistApi, fileApi, eventsApi, getURLParams
} from '../lib/electron';
import type { Note, NoteColor, ChecklistItem } from '../types';
import { NOTE_COLORS, getNoteTextColor } from '../types';
import { DrawingCanvas } from './DrawingCanvas';
import { NoteColorPicker } from './NoteColorPicker';
import toast from 'react-hot-toast';

// ─── Checklist component ──────────────────────────────────────────────────────
function ChecklistView({ note, textColor, fontFamily }: { note: Note; textColor: string; fontFamily: string }) {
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
    <div className={clsx('flex flex-col h-full overflow-hidden', fontFamily)}>
      {items.length > 0 && (
        <div className="text-xs font-medium mb-2 opacity-65 flex items-center justify-between">
          <span>{completedCount} of {items.length} completed</span>
          {completedCount === items.length && items.length > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/60 px-1.5 py-0.5 rounded-full">
              All done! 🎉
            </span>
          )}
        </div>
      )}
      <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0 pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className={clsx(
              'flex items-center gap-2.5 group transition-opacity',
              item.is_completed && 'opacity-50'
            )}
          >
            <button
              className="w-4 h-4 rounded border-[1.5px] flex-shrink-0 flex items-center justify-center transition-all hover:scale-105"
              style={{ borderColor: textColor }}
              onClick={() => handleToggle(item)}
              aria-label={item.is_completed ? 'Mark incomplete' : 'Mark complete'}
            >
              {item.is_completed ? (
                <svg className="w-3 h-3" fill="none" viewBox="0 0 10 10">
                  <path d="M1.5 5l2.5 3L8.5 2" stroke={textColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </button>
            <span
              className={clsx('flex-1 text-sm leading-snug', item.is_completed && 'line-through')}
              style={{ color: textColor }}
            >
              {item.text}
            </span>
            <button
              className="opacity-0 group-hover:opacity-60 hover:opacity-100 transition-opacity p-0.5"
              onClick={() => handleDelete(item.id)}
              aria-label="Delete item"
            >
              <X className="w-3 h-3" style={{ color: textColor }} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 mt-2 border-t pt-2 no-drag" style={{ borderColor: `${textColor}25` }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Add task..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent outline-none text-sm placeholder:opacity-40"
          style={{ color: textColor }}
        />
        <button
          onClick={handleAdd}
          className="text-xs px-2 py-0.5 rounded bg-black/10 hover:bg-black/20 font-medium transition-colors"
          style={{ color: textColor }}
        >
          Add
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
  const [fontFamily, setFontFamily] = useState<'sans' | 'handwriting' | 'mono'>('handwriting');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showReminderPicker, setShowReminderPicker] = useState(false);
  const [reminderAt, setReminderAt] = useState<string>('');
  const [mode, setMode] = useState<'text' | 'checklist' | 'drawing'>('text');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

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
        if (n.font_family) setFontFamily(n.font_family as 'sans' | 'handwriting' | 'mono');
        if (n.reminder_at) setReminderAt(n.reminder_at);
        if (n.note_type !== 'text') setMode(n.note_type as 'checklist' | 'drawing');
      }
    });
  }, [noteId]);

  // Listen for external color updates
  useEffect(() => {
    const handler = (color: string) => {
      setNote((prev) => (prev ? { ...prev, color: color as NoteColor } : prev));
    };
    eventsApi.on('note:colorChanged', handler as never);
    return () => eventsApi.off('note:colorChanged', handler as never);
  }, []);

  // Debounced auto-save
  const scheduleAutoSave = useCallback((updatedFields: Partial<Note> = {}) => {
    setSaveStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      if (!noteId) return;
      await notesApi.update(noteId, {
        content: contentRef.current ? contentRef.current.innerHTML : content,
        title,
        font_family: fontFamily,
        reminder_at: reminderAt || null,
        ...updatedFields,
      });
      setSaveStatus('saved');
    }, 600);
  }, [noteId, content, title, fontFamily, reminderAt]);

  // Text formatting helpers
  const applyFormat = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (contentRef.current) {
      setContent(contentRef.current.innerHTML);
      scheduleAutoSave();
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    scheduleAutoSave({ title: e.target.value });
  };

  const handleContentInput = () => {
    if (contentRef.current) {
      setContent(contentRef.current.innerHTML);
      scheduleAutoSave();
    }
  };

  const handlePin = async () => {
    if (!noteId) return;
    const newPinned = !isPinned;
    setIsPinned(newPinned);
    await noteWindowApi.pin(noteId, newPinned);
    toast.success(newPinned ? 'Pinned always on top' : 'Unpinned');
  };

  const handleColorChange = async (color: NoteColor) => {
    if (!noteId) return;
    setNote((prev) => (prev ? { ...prev, color } : prev));
    await noteWindowApi.setColor(noteId, color);
    setShowColorPicker(false);
  };

  const handleFontToggle = () => {
    const fonts: ('sans' | 'handwriting' | 'mono')[] = ['handwriting', 'sans', 'mono'];
    const nextIdx = (fonts.indexOf(fontFamily) + 1) % fonts.length;
    const nextFont = fonts[nextIdx];
    setFontFamily(nextFont);
    scheduleAutoSave({ font_family: nextFont });
  };

  const handleSaveReminder = async () => {
    if (!noteId) return;
    await notesApi.update(noteId, { reminder_at: reminderAt || null });
    setShowReminderPicker(false);
    toast.success(reminderAt ? 'Reminder set!' : 'Reminder cleared');
  };

  const handleImageAttach = async () => {
    if (!noteId || !note) return;
    try {
      const res = await fileApi.openDialog({
        title: 'Attach Image to Sticky Note',
        filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }],
        properties: ['openFile'],
      });
      if (!res.canceled && res.filePaths?.[0]) {
        const fileRes = await fileApi.read(res.filePaths[0]);
        if (fileRes.success && fileRes.data) {
          const dataUrl = `data:${fileRes.mime};base64,${fileRes.data}`;
          const currentAtts = JSON.parse(note.attachments || '[]');
          const newAtt = { id: crypto.randomUUID(), mime_type: fileRes.mime, data_url: dataUrl };
          const updated = [...currentAtts, newAtt];
          await notesApi.update(noteId, { attachments: JSON.stringify(updated) });
          setNote((prev) => prev ? { ...prev, attachments: JSON.stringify(updated) } : prev);
          toast.success('Image attached');
        }
      }
    } catch {
      toast.error('Failed to attach image');
    }
  };

  const handleImagePaste = useCallback(async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items || !noteId) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (!blob) continue;
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = reader.result as string;
          const current = JSON.parse(note?.attachments || '[]');
          const newAtt = { id: crypto.randomUUID(), mime_type: item.type, data_url: dataUrl };
          const updated = [...current, newAtt];
          await notesApi.update(noteId, { attachments: JSON.stringify(updated) });
          setNote((prev) => prev ? { ...prev, attachments: JSON.stringify(updated) } : prev);
          toast.success('Pasted image added to note!');
        };
        reader.readAsDataURL(blob);
      }
    }
  }, [noteId, note]);

  useEffect(() => {
    document.addEventListener('paste', handleImagePaste);
    return () => document.removeEventListener('paste', handleImagePaste);
  }, [handleImagePaste]);

  const handleDuplicate = async () => {
    if (!noteId) return;
    await notesApi.duplicate(noteId);
    toast.success('Note duplicated');
  };

  const handleArchive = async () => {
    if (!noteId) return;
    await notesApi.archive(noteId);
    noteWindowApi.close();
  };

  const handleDelete = async () => {
    if (!noteId) return;
    await notesApi.delete(noteId);
    noteWindowApi.close();
  };

  if (!note) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-transparent">
        <div className="w-8 h-8 rounded-full border-2 border-amber-600/30 border-t-amber-600 animate-spin" />
      </div>
    );
  }

  const bgColor = note.color || '#FFF3A3';
  const textColor = getNoteTextColor(note.color);
  const attachments = JSON.parse(note.attachments || '[]');

  const fontClass =
    fontFamily === 'handwriting'
      ? 'font-handwriting text-base tracking-wide'
      : fontFamily === 'mono'
      ? 'font-mono-note text-xs'
      : 'font-sans-note text-sm';

  const isDarkNote = textColor === '#F4F4F5' || textColor.toLowerCase() === '#ffe500' || textColor.toLowerCase() === '#93c5fd' || textColor.toLowerCase() === '#86efac' || textColor.toLowerCase() === '#e9d5ff';

  return (
    <div className="relative w-screen h-screen p-2.5 overflow-hidden flex flex-col select-none">
      {/* ─── Translucent Tape Strip (Top-Left Angle) ────────────────────── */}
      <div
        className="note-tape"
        title="Drag note"
        style={{
          cursor: 'grab',
          background: isDarkNote
            ? 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(180,180,190,0.1) 50%, rgba(255,255,255,0.18) 100%)'
            : undefined,
          borderLeft: isDarkNote ? '1px dashed rgba(255,255,255,0.25)' : undefined,
          borderRight: isDarkNote ? '1px dashed rgba(255,255,255,0.25)' : undefined,
        }}
      />

      {/* ─── Physical Paper Note Container ──────────────────────────────── */}
      <div
        className={clsx(
          'sticky-note flex-1 flex flex-col relative',
          isPinned && 'pinned'
        )}
        style={{
          backgroundColor: bgColor,
          color: textColor,
          backgroundImage: isDarkNote
            ? 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(255, 255, 255, 0.06) 27px, rgba(255, 255, 255, 0.06) 28px)'
            : 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(180, 145, 30, 0.22) 27px, rgba(180, 145, 30, 0.22) 28px)',
          backgroundAttachment: 'local',
        }}
      >
        {/* Subtle top edge highlight */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/20 pointer-events-none" />

        {/* ─── Header & Window Controls ─────────────────────────────────── */}
        <div
          className="drag-handle flex items-center justify-between px-3 pt-3 pb-1 flex-shrink-0"
          style={{ cursor: 'grab' }}
        >
          {/* Left badge indicator */}
          <div className="flex items-center gap-1.5 no-drag">
            {isPinned && (
              <span className="flex items-center gap-1 text-[11px] font-medium bg-current/10 px-1.5 py-0.5 rounded-full">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
            {note.reminder_at && (
              <span
                className="flex items-center gap-1 text-[11px] font-medium bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full cursor-pointer hover:bg-amber-500/30"
                onClick={() => setShowReminderPicker(true)}
                title={`Reminder set for ${new Date(note.reminder_at).toLocaleString()}`}
              >
                <Clock className="w-2.5 h-2.5" /> {new Date(note.reminder_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </span>
            )}
            <span className="text-[10px] opacity-40 ml-1">
              {saveStatus === 'saving' ? 'Saving...' : ''}
            </span>
          </div>

          {/* Mode switcher (Text / Checklist / Draw) */}
          <div className="flex items-center gap-1 bg-current/10 rounded-lg p-0.5 no-drag">
            <button
              onClick={() => setMode('text')}
              title="Text Mode"
              className={clsx(
                'px-1.5 py-0.5 rounded text-xs transition-all flex items-center gap-1',
                mode === 'text' ? 'bg-current/20 font-semibold opacity-100' : 'opacity-40 hover:opacity-80'
              )}
            >
              <Type className="w-3 h-3" />
            </button>
            <button
              onClick={() => setMode('checklist')}
              title="Checklist Mode"
              className={clsx(
                'px-1.5 py-0.5 rounded text-xs transition-all flex items-center gap-1',
                mode === 'checklist' ? 'bg-current/20 font-semibold opacity-100' : 'opacity-40 hover:opacity-80'
              )}
            >
              <CheckSquare className="w-3 h-3" />
            </button>
            <button
              onClick={() => setMode('drawing')}
              title="Drawing Canvas"
              className={clsx(
                'px-1.5 py-0.5 rounded text-xs transition-all flex items-center gap-1',
                mode === 'drawing' ? 'bg-current/20 font-semibold opacity-100' : 'opacity-40 hover:opacity-80'
              )}
            >
              <PenLine className="w-3 h-3" />
            </button>
          </div>

          {/* Window control buttons */}
          <div className="flex items-center gap-1 no-drag">
            <button
              onClick={handlePin}
              title={isPinned ? 'Unpin from Top' : 'Pin Always on Top'}
              className="w-5 h-5 rounded flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/15 transition-all"
            >
              {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
            </button>
            <button
              onClick={() => noteWindowApi.minimize()}
              title="Minimize Note"
              className="w-5 h-5 rounded flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/15 transition-all"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              onClick={() => noteWindowApi.close()}
              title="Close to Tray (still saved)"
              className="w-5 h-5 rounded flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-current/15 transition-all"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* ─── Title Field ──────────────────────────────────────────────── */}
        <div className="px-4 pb-1 flex-shrink-0 no-drag">
          <input
            type="text"
            placeholder="Title..."
            value={title}
            onChange={handleTitleChange}
            className={clsx(
              'w-full bg-transparent outline-none font-bold placeholder:opacity-35 leading-tight',
              fontFamily === 'handwriting' ? 'font-handwriting text-xl' : 'text-base font-semibold'
            )}
            style={{ color: textColor }}
          />
        </div>

        {/* ─── Note Body ────────────────────────────────────────────────── */}
        <div className="flex-1 px-4 pb-2 overflow-hidden flex flex-col no-drag min-h-0">
          {mode === 'text' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div
                ref={contentRef}
                contentEditable
                suppressContentEditableWarning
                onInput={handleContentInput}
                className={clsx(
                  'flex-1 outline-none note-content overflow-y-auto leading-relaxed select-text',
                  fontClass
                )}
                style={{ color: textColor }}
                data-placeholder="Write your note here..."
                dangerouslySetInnerHTML={{ __html: content }}
              />

              {/* Attachments preview */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t" style={{ borderColor: `${textColor}20` }}>
                  {attachments.map((att: { id: string; data_url?: string; mime_type: string }) => (
                    att.data_url && att.mime_type.startsWith('image/') && (
                      <div key={att.id} className="relative group">
                        <img
                          src={att.data_url}
                          alt="attached"
                          className="w-16 h-16 object-cover rounded shadow-sm border border-black/10 cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => window.open(att.data_url)}
                        />
                      </div>
                    )
                  ))}
                </div>
              )}
            </div>
          )}

          {mode === 'checklist' && (
            <ChecklistView note={note} textColor={textColor} fontFamily={fontClass} />
          )}

          {mode === 'drawing' && (
            <DrawingCanvas
              noteId={note.id}
              drawingData={note.drawing_data}
              color={textColor}
            />
          )}
        </div>

        {/* ─── Contextual Formatting & Action Bar ────────────────────────── */}
        <div className="px-3 py-1.5 border-t flex items-center justify-between no-drag text-xs opacity-70 hover:opacity-100 transition-opacity" style={{ borderColor: `${textColor}20` }}>
          {/* Formatting buttons */}
          <div className="flex items-center gap-1">
            {mode === 'text' && (
              <>
                <button
                  onClick={() => applyFormat('bold')}
                  title="Bold (Ctrl+B)"
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => applyFormat('italic')}
                  title="Italic (Ctrl+I)"
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => applyFormat('underline')}
                  title="Underline (Ctrl+U)"
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => applyFormat('insertUnorderedList')}
                  title="Bullet List"
                  className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <div className="w-px h-3.5 bg-current/20 mx-0.5" />
              </>
            )}

            {/* Font selector */}
            <button
              onClick={handleFontToggle}
              title={`Font: ${fontFamily === 'handwriting' ? 'Handwritten' : fontFamily === 'mono' ? 'Monospace' : 'Sans'}. Click to cycle.`}
              className="px-1.5 py-0.5 rounded hover:bg-current/15 text-[11px] font-medium flex items-center gap-1 transition-colors"
            >
              <span>{fontFamily === 'handwriting' ? '✍ Handwriting' : fontFamily === 'mono' ? '⌨ Mono' : '🔤 Sans'}</span>
            </button>

            {/* Color palette */}
            <div className="relative">
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                title="Change Note Color"
                className="w-5 h-5 rounded-full border border-black/25 flex items-center justify-center hover:scale-110 transition-transform shadow-sm"
                style={{ backgroundColor: bgColor }}
              />
              {showColorPicker && (
                <div className="absolute bottom-7 left-0 z-50">
                  <NoteColorPicker currentColor={note.color} onSelect={handleColorChange} />
                </div>
              )}
            </div>

            {/* Image attachment */}
            <button
              onClick={handleImageAttach}
              title="Attach Image"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              <Image className="w-3.5 h-3.5" />
            </button>

            {/* Reminder */}
            <div className="relative">
              <button
                onClick={() => setShowReminderPicker(!showReminderPicker)}
                title="Set Reminder"
                className={clsx(
                  'w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors',
                  note.reminder_at && 'text-amber-400 font-bold'
                )}
              >
                <Bell className="w-3.5 h-3.5" />
              </button>
              {showReminderPicker && (
                <div className="absolute bottom-7 left-0 z-50 bg-[#181818] border border-[#27272A] rounded-2xl p-3.5 shadow-2xl text-white w-64 text-xs space-y-2.5">
                  <p className="font-semibold text-sm flex items-center gap-1.5 text-zinc-100">
                    <Clock className="w-4 h-4 text-[#FFE500]" /> Scheduled Reminder
                  </p>
                  <input
                    type="datetime-local"
                    value={reminderAt ? reminderAt.slice(0, 16) : ''}
                    onChange={(e) => setReminderAt(e.target.value ? new Date(e.target.value).toISOString() : '')}
                    className="w-full bg-[#111111] border border-[#27272A] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FFE500]"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => { setReminderAt(''); handleSaveReminder(); }}
                      className="text-red-400 hover:text-red-300 font-medium"
                    >
                      Clear
                    </button>
                    <button
                      onClick={handleSaveReminder}
                      className="px-3 py-1 bg-[#FFE500] text-black font-bold rounded-lg hover:bg-[#F2D900] shadow-sm"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1">
            <button
              onClick={handleDuplicate}
              title="Duplicate Note"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleArchive}
              title="Archive Note"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDelete}
              title="Move to Trash"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-current/15 text-red-400 hover:text-red-300 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
