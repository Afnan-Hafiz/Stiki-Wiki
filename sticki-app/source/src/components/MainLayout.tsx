import { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Monitor, StickyNote, Users, Share2, Send, CheckSquare,
  UserPlus, Archive, Settings, Search, Plus, ChevronLeft,
  ChevronRight, Eye, EyeOff, LocateFixed, LogIn
} from 'lucide-react';
import clsx from 'clsx';
import { useNotesStore } from '../store/notesStore';
import { useAuthStore } from '../store/authStore';
import { notesApi } from '../lib/electron';
import { windowApi } from '../lib/electron';
import toast from 'react-hot-toast';
import type { NavSection } from '../types';

// ─── Title bar ────────────────────────────────────────────────────────────────
function TitleBar() {
  return (
    <div
      className="flex items-center justify-between h-10 px-4 border-b border-white/8 flex-shrink-0"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => windowApi.close()}
            className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 transition-colors"
            aria-label="Close"
          />
          <button
            onClick={() => windowApi.minimize()}
            className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-400 transition-colors"
            aria-label="Minimize"
          />
          <button
            onClick={() => windowApi.maximize()}
            className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-400 transition-colors"
            aria-label="Maximize"
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-display font-semibold gradient-text">Stiki-Wiki</span>
        <span className="text-xs text-muted">✨</span>
      </div>
      <div className="w-16" />
    </div>
  );
}

// ─── Nav items ────────────────────────────────────────────────────────────────
const navItems: { label: string; path: string; section: NavSection; icon: React.ElementType }[] = [
  { label: 'My Desktop', path: '/desktop', section: 'desktop', icon: Monitor },
  { label: 'All Notes', path: '/all-notes', section: 'all-notes', icon: StickyNote },
  { label: 'Shared With Me', path: '/shared-with-me', section: 'shared-with-me', icon: Share2 },
  { label: 'Sent Notes', path: '/sent-notes', section: 'sent-notes', icon: Send },
  { label: 'Tasks', path: '/tasks', section: 'tasks', icon: CheckSquare },
  { label: 'Friends', path: '/friends', section: 'friends', icon: UserPlus },
  { label: 'Teams', path: '/teams', section: 'teams', icon: Users },
  { label: 'Archived', path: '/archived', section: 'archived', icon: Archive },
  { label: 'Settings', path: '/settings', section: 'settings', icon: Settings },
];

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const notes = useNotesStore((s) => s.notes);
  const addNote = useNotesStore((s) => s.addNote);
  const loadNotes = useNotesStore((s) => s.loadNotes);

  const activeNotes = notes.filter(n => !n.is_archived && !n.is_deleted);
  const noteCount = activeNotes.length;
  const desktopCount = activeNotes.filter(n => n.placement?.is_visible !== 0).length;

  const handleNewNote = useCallback(async () => {
    try {
      const note = await notesApi.create({});
      if (note) {
        addNote(note);
        await loadNotes();
        toast.success('Note placed on your desktop!');
      }
    } catch (err) {
      toast.error('Failed to create note');
    }
  }, [addNote, loadNotes]);

  const handleShowAll = () => notesApi.showAll().then(() => toast.success('All notes visible'));
  const handleHideAll = () => notesApi.hideAll().then(() => toast.success('All notes hidden'));
  const handleRecover = () => notesApi.recoverPositions().then(() => toast.success('Note positions recovered'));

  return (
    <motion.div
      className="flex flex-col h-full border-r border-white/8 bg-surface flex-shrink-0 overflow-hidden"
      animate={{ width: collapsed ? 60 : 220 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* New note button */}
      <div className={clsx('p-3 flex-shrink-0', collapsed ? 'flex justify-center' : '')}>
        <motion.button
          className={clsx(
            'btn-primary w-full flex items-center gap-2',
            collapsed ? 'w-9 h-9 p-0 justify-center rounded-xl' : ''
          )}
          onClick={handleNewNote}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          aria-label="Create new note"
          title="New Note (Ctrl+Shift+N)"
        >
          <Plus className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>New Note</span>}
        </motion.button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-1 overflow-y-auto space-y-0.5">
        {navItems.map(({ label, path, section, icon: Icon }) => {
          const isActive = location.pathname === path;
          return (
            <button
              key={path}
              className={clsx('nav-item w-full text-left', isActive && 'active', collapsed && 'justify-center')}
              onClick={() => navigate(path)}
              title={collapsed ? label : undefined}
              aria-label={label}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && (
                <span className="flex-1 truncate">{label}</span>
              )}
              {!collapsed && label === 'All Notes' && noteCount > 0 && (
                <span className="badge bg-white/10 text-muted text-xs">{noteCount}</span>
              )}
              {!collapsed && label === 'My Desktop' && desktopCount > 0 && (
                <span className="badge bg-white/10 text-muted text-xs">{desktopCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop controls */}
      {!collapsed && (
        <div className="px-3 py-2 border-t border-white/8 space-y-1">
          <p className="text-xs text-muted px-2 py-1 font-medium">Desktop</p>
          <button className="nav-item w-full text-left text-xs" onClick={handleShowAll}>
            <Eye className="w-3.5 h-3.5" />
            <span>Show all notes</span>
          </button>
          <button className="nav-item w-full text-left text-xs" onClick={handleHideAll}>
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hide all notes</span>
          </button>
          <button className="nav-item w-full text-left text-xs" onClick={handleRecover}>
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Find my notes</span>
          </button>
        </div>
      )}

      {/* User area */}
      <div className={clsx('px-3 py-3 border-t border-white/8 flex items-center gap-2', collapsed && 'justify-center')}>
        {user ? (
          <>
            <div className="w-7 h-7 rounded-full bg-primary/30 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
              {(user.display_name || user.username || 'U')[0].toUpperCase()}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{user.display_name || user.username}</p>
                <p className="text-xs text-muted truncate">@{user.username}</p>
              </div>
            )}
          </>
        ) : (
          <>
            <button
              className={clsx('nav-item', collapsed ? 'w-9 h-9 p-0 justify-center' : 'w-full')}
              onClick={() => navigate('/settings')}
              title="Sign in"
            >
              <LogIn className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span>Sign In</span>}
            </button>
          </>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        className="flex items-center justify-center h-8 border-t border-white/8 text-muted hover:text-white transition-colors"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </motion.div>
  );
}

// ─── Search bar ───────────────────────────────────────────────────────────────
function SearchBar() {
  const { searchQuery, setSearchQuery } = useNotesStore();

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
      <input
        type="search"
        placeholder="Search notes... (Ctrl+F)"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="input pl-9 w-72"
        aria-label="Search notes"
      />
    </div>
  );
}

// ─── Main Layout ─────────────────────────────────────────────────────────────
export function MainLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex flex-col h-screen bg-surface overflow-hidden app-background">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-white/8 flex-shrink-0">
            <SearchBar />
            <div className="flex items-center gap-2">
              {/* Intentionally minimal */}
            </div>
          </div>
          {/* Content */}
          <main className="flex-1 overflow-auto">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
