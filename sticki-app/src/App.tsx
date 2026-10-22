import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { MainLayout } from './components/MainLayout';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AllNotes } from './components/sections/AllNotes';
import { DesktopView } from './components/sections/DesktopView';
import { TasksView } from './components/sections/TasksView';
import { SharedWithMe } from './components/sections/SharedWithMe';
import { SentNotes } from './components/sections/SentNotes';
import { FriendsView } from './components/sections/FriendsView';
import { TeamsView } from './components/sections/TeamsView';
import { ArchivedView } from './components/sections/ArchivedView';
import { SettingsView } from './components/sections/SettingsView';
import { useNotesStore } from './store/notesStore';
import { eventsApi } from './lib/electron';

export default function App() {
  const loadNotes = useNotesStore((s) => s.loadNotes);
  const isFirstRun = false; // TODO: check settings for first run

  useEffect(() => {
    loadNotes();

    // Reload notes when main process signals an update
    const handler = () => loadNotes();
    eventsApi.on('notes:updated', handler);
    return () => eventsApi.off('notes:updated', handler);
  }, [loadNotes]);

  if (isFirstRun) {
    return <WelcomeScreen onComplete={() => {}} />;
  }

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/desktop" replace />} />
        <Route path="/desktop" element={<DesktopView />} />
        <Route path="/all-notes" element={<AllNotes />} />
        <Route path="/shared-with-me" element={<SharedWithMe />} />
        <Route path="/sent-notes" element={<SentNotes />} />
        <Route path="/tasks" element={<TasksView />} />
        <Route path="/friends" element={<FriendsView />} />
        <Route path="/teams" element={<TeamsView />} />
        <Route path="/archived" element={<ArchivedView />} />
        <Route path="/settings" element={<SettingsView />} />
      </Routes>
    </MainLayout>
  );
}
