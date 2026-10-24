import { motion } from 'framer-motion';
import { CheckSquare, Clock, AlertTriangle } from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { checklistApi, notesApi } from '../../lib/electron';
import type { ChecklistItem, Note } from '../../types';
import { getNoteTextColor } from '../../types';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useState, useMemo } from 'react';

export function TasksView() {
  const rawNotes = useNotesStore((s) => s.notes);
  const updateNote = useNotesStore((s) => s.updateNote);

  const taskNotes = useMemo(() => {
    return (Array.isArray(rawNotes) ? rawNotes : []).filter(
      (n) =>
        n &&
        !n.is_deleted &&
        !n.is_archived &&
        (n.note_type === 'checklist' || (Array.isArray(n.checklist_items) && n.checklist_items.length > 0))
    );
  }, [rawNotes]);

  const allItems = useMemo(() => {
    return taskNotes.flatMap((note) =>
      (note.checklist_items || []).map((item) => ({ ...item, note }))
    );
  }, [taskNotes]);

  const pending = useMemo(() => allItems.filter((i) => !i.is_completed), [allItems]);
  const completed = useMemo(() => allItems.filter((i) => i.is_completed), [allItems]);
  const overdue = useMemo(() => pending.filter((i) => i.due_at && new Date(i.due_at) < new Date()), [pending]);

  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'overdue'>('active');

  const displayed = filter === 'all' ? allItems
    : filter === 'active' ? pending
    : filter === 'completed' ? completed
    : overdue;

  const handleToggle = async (item: ChecklistItem & { note: Note }) => {
    const newVal = item.is_completed ? 0 : 1;
    await checklistApi.update(item.id, { is_completed: newVal });
    updateNote(item.note.id, {
      checklist_items: item.note.checklist_items?.map((i) =>
        i.id === item.id ? { ...i, is_completed: newVal } : i
      ),
    });
  };

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-primary" />
            Tasks
          </h1>
          <p className="text-muted text-sm mt-1">
            {pending.length} active · {completed.length} completed
            {overdue.length > 0 && ` · ${overdue.length} overdue`}
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['active', 'all', 'completed', 'overdue'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-all capitalize',
              filter === f ? 'bg-[#FFE500] text-black font-bold shadow-sm' : 'btn-ghost'
            )}
          >
            {f === 'overdue' && overdue.length > 0
              ? <span className="flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> {f} ({overdue.length})</span>
              : f}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-5xl mb-4">✅</div>
          <h2 className="text-lg font-display font-semibold mb-1">
            {filter === 'completed' ? 'No completed tasks' :
             filter === 'overdue' ? 'No overdue tasks!' :
             'All caught up!'}
          </h2>
          <p className="text-muted text-sm">Add checklist items to your notes to see them here.</p>
        </motion.div>
      ) : (
        <div className="space-y-2 overflow-y-auto">
          {displayed.map((item) => {
            const textColor = getNoteTextColor(item.note.color);
            const isOverdue = item.due_at && new Date(item.due_at) < new Date() && !item.is_completed;
            return (
              <motion.div
                key={item.id}
                layout
                className="flex items-center gap-3 glass rounded-xl px-4 py-3 cursor-pointer hover:bg-white/8 transition-colors"
                onClick={() => handleToggle(item)}
              >
                <div
                  className={clsx(
                    'w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all',
                    item.is_completed ? 'bg-green-500/40 border-green-500' : 'border-white/30'
                  )}
                >
                  {item.is_completed && (
                    <svg className="w-3 h-3 text-green-400" fill="none" viewBox="0 0 12 12">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={clsx('text-sm', item.is_completed && 'line-through text-muted')}>
                    {item.text}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="text-xs px-1.5 py-0.5 rounded"
                      style={{ backgroundColor: `${item.note.color}80`, color: textColor }}
                    >
                      {item.note.title || 'Untitled note'}
                    </span>
                    {item.due_at && (
                      <span className={clsx('text-xs flex items-center gap-1', isOverdue ? 'text-red-400' : 'text-muted')}>
                        <Clock className="w-3 h-3" />
                        {new Date(item.due_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                {isOverdue && <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
