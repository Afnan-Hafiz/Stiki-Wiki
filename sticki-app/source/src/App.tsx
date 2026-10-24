import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { MainLayout } from './components/MainLayout';
import { AuthView } from './components/AuthView';
import { TitleBar } from './components/TitleBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AllNotes } from './components/sections/AllNotes';
import { DesktopView } from './components/sections/DesktopView';
import { TasksView } from './components/sections/TasksView';
import { RemindersView } from './components/sections/RemindersView';
import { SharedWithMe } from './components/sections/SharedWithMe';
import { SentNotes } from './components/sections/SentNotes';
import { FriendsView } from './components/sections/FriendsView';
import { TeamsView } from './components/sections/TeamsView';
import { ArchivedView } from './components/sections/ArchivedView';
import { TrashView } from './components/sections/TrashView';
import { SettingsView } from './components/sections/SettingsView';
import { useNotesStore } from './store/notesStore';
import { useAuthStore } from './store/authStore';
import { eventsApi, notificationApi } from './lib/electron';

export default function App() {
  const { user, isGuest, settings } = useAuthStore();
  const loadNotes = useNotesStore((s) => s.loadNotes);
  const loadTrash = useNotesStore((s) => s.loadTrash);
  const notes = useNotesStore((s) => s.notes);

  useEffect(() => {
    const theme = settings?.theme === 'light' ? 'light' : 'dark';
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
  }, [settings?.theme]);

  useEffect(() => {
    loadNotes();
    loadTrash();

    // Reload notes when main process signals an update
    const handler = () => {
      loadNotes();
      loadTrash();
    };
    eventsApi.on('notes:updated', handler);
    return () => eventsApi.off('notes:updated', handler);
  }, [loadNotes, loadTrash]);

  // Periodic reminder checking for desktop notifications
  useEffect(() => {
    const checkReminders = () => {
      const now = Date.now();
      const noteList = Array.isArray(notes) ? notes : [];
      for (const note of noteList) {
        if (note?.reminder_at && !note.is_archived && !note.is_deleted) {
          const reminderTime = new Date(note.reminder_at).getTime();
          if (!isNaN(reminderTime) && reminderTime <= now && now - reminderTime < 60000) {
            notificationApi.show(
              note.title || 'Note Reminder',
              note.content
                ? String(note.content).replace(/<[^>]*>/g, ' ').slice(0, 100)
                : 'You have a scheduled sticky note reminder.'
            );
          }
        }
      }
    };

    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, [notes]);

  const hasAccess = !!user || isGuest;

  return (
    <ErrorBoundary>
      {!hasAccess ? (
        <div className="flex flex-col h-screen overflow-hidden bg-[#0A0A0A]">
          <TitleBar title="Stiki.Wiki" subtitle="Welcome" />
          <div className="flex-1 overflow-auto">
            <AuthView />
          </div>
        </div>
      ) : (
        <MainLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/desktop" replace />} />
            <Route path="/desktop" element={<DesktopView />} />
            <Route path="/all-notes" element={<AllNotes />} />
            <Route path="/shared-with-me" element={<SharedWithMe />} />
            <Route path="/sent-notes" element={<SentNotes />} />
            <Route path="/tasks" element={<TasksView />} />
            <Route path="/reminders" element={<RemindersView />} />
            <Route path="/friends" element={<FriendsView />} />
            <Route path="/teams" element={<TeamsView />} />
            <Route path="/archived" element={<ArchivedView />} />
            <Route path="/trash" element={<TrashView />} />
            <Route path="/settings" element={<SettingsView />} />
            <Route path="*" element={<Navigate to="/desktop" replace />} />
          </Routes>
        </MainLayout>
      )}
    </ErrorBoundary>
  );
}
