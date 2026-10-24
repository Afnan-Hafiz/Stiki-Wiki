import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Clock, Calendar, CheckCircle2, AlertCircle,
  Plus, ExternalLink, X, RotateCcw
} from 'lucide-react';
import { useNotesStore } from '../../store/notesStore';
import { notesApi, noteWindowApi, notificationApi } from '../../lib/electron';
import { getNoteTextColor } from '../../types';
import toast from 'react-hot-toast';

export function RemindersView() {
  const { notes, updateNote } = useNotesStore();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'upcoming' | 'overdue'>('all');

  const notesWithReminders = notes.filter((n) => !n.is_deleted && !n.is_archived && !!n.reminder_at);

  const now = Date.now();
  const overdueNotes = notesWithReminders.filter((n) => new Date(n.reminder_at!).getTime() < now);
  const upcomingNotes = notesWithReminders.filter((n) => new Date(n.reminder_at!).getTime() >= now);

  const filteredNotes =
    selectedFilter === 'overdue'
      ? overdueNotes
      : selectedFilter === 'upcoming'
      ? upcomingNotes
      : notesWithReminders;

  const handleOpenNote = (id: string) => {
    noteWindowApi.show(id);
  };

  const handleDismissReminder = async (id: string) => {
    await notesApi.update(id, { reminder_at: null });
    updateNote(id, { reminder_at: null });
    toast.success('Reminder dismissed');
  };

  const handleSnooze = async (id: string, hours: number) => {
    const nextDate = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    await notesApi.update(id, { reminder_at: nextDate });
    updateNote(id, { reminder_at: nextDate });
    toast.success(`Snoozed for ${hours} hour${hours > 1 ? 's' : ''}`);
  };

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-amber-400" />
            Reminders
          </h1>
          <p className="text-muted text-sm mt-1">
            Track scheduled dates, alerts, and timed sticky notes.
          </p>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'all' ? 'bg-[#FFE500] text-black font-bold shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            All ({notesWithReminders.length})
          </button>
          <button
            onClick={() => setSelectedFilter('upcoming')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'upcoming' ? 'bg-[#FFE500] text-black font-bold shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Upcoming ({upcomingNotes.length})
          </button>
          <button
            onClick={() => setSelectedFilter('overdue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'overdue' ? 'bg-red-500 text-white font-bold shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Overdue ({overdueNotes.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {filteredNotes.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-white/10 rounded-2xl">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
            <Bell className="w-7 h-7 text-muted" />
          </div>
          <h3 className="text-base font-semibold">No active reminders</h3>
          <p className="text-muted text-xs max-w-sm mt-1">
            Click the bell icon on any sticky note to set a reminder date and time.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-w-3xl pb-6">
          <AnimatePresence>
            {filteredNotes.map((note) => {
              const reminderDate = new Date(note.reminder_at!);
              const isOverdue = reminderDate.getTime() < now;
              const textColor = getNoteTextColor(note.color);
              const preview = note.content ? note.content.replace(/<[^>]*>/g, ' ').slice(0, 100) : '';

              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all hover:border-white/20"
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    {/* Small color swatch representing the note */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border border-black/10"
                      style={{ backgroundColor: note.color, color: textColor }}
                    >
                      <Clock className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-sm truncate">
                          {note.title || 'Untitled Note'}
                        </h4>
                        {isOverdue ? (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-red-400 bg-red-500/15 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" /> Overdue
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Scheduled
                          </span>
                        )}
                      </div>

                      {preview && (
                        <p className="text-xs text-muted truncate mt-0.5">
                          {preview}
                        </p>
                      )}

                      <p className="text-[11px] text-muted-light mt-1 flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-muted" />
                        {reminderDate.toLocaleString([], {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleSnooze(note.id, 1)}
                      className="px-2.5 py-1.5 rounded-xl border border-white/10 hover:bg-white/10 text-xs text-muted hover:text-white transition-colors"
                      title="Snooze 1 hour"
                    >
                      Snooze 1h
                    </button>
                    <button
                      onClick={() => handleOpenNote(note.id)}
                      className="btn-primary text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                    >
                      Open Note <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleDismissReminder(note.id)}
                      className="w-8 h-8 rounded-xl hover:bg-white/10 flex items-center justify-center text-muted hover:text-white"
                      title="Dismiss reminder"
                    >
                      <X className="w-4 h-4" />
                    </button>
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
