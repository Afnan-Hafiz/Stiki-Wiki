import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Monitor, StickyNote, Users, Share2, Send, CheckSquare,
  UserPlus, Archive, Settings, Search, Plus, ChevronLeft,
  ChevronRight, LogIn, Bell, Trash2, Sun, Moon, Laptop,
  CheckCircle2, LogOut, ArrowUpDown, Sparkles, PenTool, ChevronDown
} from 'lucide-react';
import clsx from 'clsx';
import { useNotesStore } from '../store/notesStore';
import { useAuthStore } from '../store/authStore';
import { notesApi, noteWindowApi } from '../lib/electron';
import toast from 'react-hot-toast';
import type { NavSection, NoteType } from '../types';
import { NOTE_COLORS } from '../types';
import { TitleBar } from './TitleBar';

interface NavItemConfig {
  label: string;
  path: string;
  section: NavSection;
  icon: React.ElementType;
}

// ─── Grouped navigation sections ─────────────────────────────────────────────
const workspaceItems: NavItemConfig[] = [
  { label: 'My Desktop', path: '/desktop', section: 'desktop', icon: Monitor },
  { label: 'All Notes', path: '/all-notes', section: 'all-notes', icon: StickyNote },
  { label: 'Tasks', path: '/tasks', section: 'tasks', icon: CheckSquare },
  { label: 'Reminders', path: '/reminders', section: 'reminders', icon: Bell },
];

const collaborationItems: NavItemConfig[] = [
  { label: 'Shared With Me', path: '/shared-with-me', section: 'shared-with-me', icon: Share2 },
  { label: 'Sent Notes', path: '/sent-notes', section: 'sent-notes', icon: Send },
  { label: 'Friends', path: '/friends', section: 'friends', icon: UserPlus },
  { label: 'Teams', path: '/teams', section: 'teams', icon: Users },
];

const organizationItems: NavItemConfig[] = [
  { label: 'Archived', path: '/archived', section: 'archived', icon: Archive },
  { label: 'Trash', path: '/trash', section: 'trash', icon: Trash2 },
];

// ─── Sidebar component ────────────────────────────────────────────────────────
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isGuest } = useAuthStore();
  const rawNotes = useNotesStore((s) => s.notes);
  const rawTrash = useNotesStore((s) => s.trashNotes);
  const notes = Array.isArray(rawNotes) ? rawNotes : [];
  const trashNotes = Array.isArray(rawTrash) ? rawTrash : [];
  const addNote = useNotesStore((s) => s.addNote);
  const loadNotes = useNotesStore((s) => s.loadNotes);

  const activeNotes = notes.filter((n) => n && !n.is_archived && !n.is_deleted);
  const noteCount = activeNotes.length;
  const desktopCount = activeNotes.filter((n) => n?.placement?.is_visible !== 0).length;
  const taskCount = activeNotes.filter((n) => n?.note_type === 'checklist' || (Array.isArray(n?.checklist_items) && n.checklist_items.length > 0)).length;
  const reminderCount = activeNotes.filter((n) => !!n?.reminder_at).length;
  const trashCount = trashNotes.length;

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

  const handleNewNote = useCallback(async (type: NoteType = 'text') => {
    setShowTypeMenu(false);
    try {
      const note = await notesApi.create({ note_type: type });
      if (note) {
        addNote(note);
        await noteWindowApi.show(note.id);
        await loadNotes();
        const typeLabel = type === 'checklist' ? 'Checklist' : type === 'drawing' ? 'Sketch note' : 'Sticky note';
        toast.success(`${typeLabel} placed on your desktop!`);
      }
    } catch {
      toast.error('Failed to create note');
    }
  }, [addNote, loadNotes]);

  const renderNavButton = ({ label, path, icon: Icon }: NavItemConfig) => {
    const isActive = location.pathname === path;
    let badgeCount: number | null = null;
    if (label === 'My Desktop' && desktopCount > 0) badgeCount = desktopCount;
    else if (label === 'All Notes' && noteCount > 0) badgeCount = noteCount;
    else if (label === 'Tasks' && taskCount > 0) badgeCount = taskCount;
    else if (label === 'Reminders' && reminderCount > 0) badgeCount = reminderCount;
    else if (label === 'Trash' && trashCount > 0) badgeCount = trashCount;

    return (
      <button
        key={path}
        className={clsx(
          'nav-item w-full text-left group',
          isActive && 'active',
          collapsed && 'justify-center px-0'
        )}
        onClick={() => navigate(path)}
        title={collapsed ? label : undefined}
        aria-label={label}
      >
        <Icon className={clsx(
          'w-4 h-4 flex-shrink-0 transition-colors',
          isActive ? 'text-[#FFE500]' : 'text-zinc-400 group-hover:text-white'
        )} />
        {!collapsed && (
          <span className="flex-1 truncate">{label}</span>
        )}
        {!collapsed && badgeCount !== null && (
          <span className={clsx(
            'badge text-[11px] px-1.5 py-0.2 rounded-md font-medium',
            label === 'Reminders'
              ? 'bg-amber-500/20 text-amber-300'
              : label === 'Trash'
              ? 'bg-red-500/20 text-red-300'
              : 'bg-zinc-800 text-zinc-400 group-hover:text-zinc-200'
          )}>
            {badgeCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <motion.aside
      className="flex flex-col h-full border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex-shrink-0 select-none overflow-hidden"
      animate={{ width: collapsed ? 64 : 225 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* ─── Top "+ New Note" action ───────────────────────────────────── */}
      <div className={clsx('p-3 flex-shrink-0 relative', collapsed ? 'flex justify-center' : '')} ref={typeMenuRef}>
        <div className={clsx('flex items-center rounded-xl overflow-hidden shadow-sm bg-[#FFE500]', collapsed ? 'w-10 h-10 justify-center' : 'w-full')}>
          <motion.button
            className={clsx(
              'flex items-center gap-2 font-bold bg-[#FFE500] hover:bg-[#F2D900] active:scale-[0.98] text-black transition-all',
              collapsed ? 'w-10 h-10 justify-center p-0' : 'flex-1 py-2 px-3 text-xs'
            )}
            onClick={() => handleNewNote('text')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            aria-label="Create new note"
            title="Create New Sticky Note (Ctrl+Shift+N)"
          >
            <Plus className="w-4 h-4 flex-shrink-0 text-black stroke-[2.5]" />
            {!collapsed && <span>New Note</span>}
          </motion.button>
          {!collapsed && (
            <button
              onClick={() => setShowTypeMenu(!showTypeMenu)}
              className="px-2 py-2 hover:bg-black/10 text-black transition-colors border-l border-black/10"
              title="Choose Note Type"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {showTypeMenu && (
          <div className="absolute left-3 right-3 top-14 z-50 p-1.5 bg-[#181818] border border-[#27272A] rounded-xl shadow-2xl text-xs space-y-1">
            <button
              onClick={() => handleNewNote('text')}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
            >
              <StickyNote className="w-3.5 h-3.5 text-[#FFE500]" />
              <div>
                <div className="font-semibold text-white">Text Note</div>
                <div className="text-[10px] text-zinc-400">Jot thoughts</div>
              </div>
            </button>
            <button
              onClick={() => handleNewNote('checklist')}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
              <div>
                <div className="font-semibold text-white">Checklist</div>
                <div className="text-[10px] text-zinc-400">To-do checkmarks</div>
              </div>
            </button>
            <button
              onClick={() => handleNewNote('drawing')}
              className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-zinc-200 hover:bg-white/10 transition-colors"
            >
              <PenTool className="w-3.5 h-3.5 text-purple-400" />
              <div>
                <div className="font-semibold text-white">Sketch / Drawing</div>
                <div className="text-[10px] text-zinc-400">Doodle canvas</div>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* ─── Navigation Groups ────────────────────────────────────────── */}
      <nav className="flex-1 px-2.5 py-1 overflow-y-auto space-y-4">
        {/* Workspace section */}
        <div>
          {!collapsed && (
            <div className="nav-section-title">Workspace</div>
          )}
          <div className="space-y-0.5">
            {workspaceItems.map(renderNavButton)}
          </div>
        </div>

        {/* Collaboration section */}
        <div>
          {!collapsed && (
            <div className="nav-section-title">Collaboration</div>
          )}
          <div className="space-y-0.5">
            {collaborationItems.map(renderNavButton)}
          </div>
        </div>

        {/* Organization section */}
        <div>
          {!collapsed && (
            <div className="nav-section-title">Organization</div>
          )}
          <div className="space-y-0.5">
            {organizationItems.map(renderNavButton)}
          </div>
        </div>
      </nav>

      {/* ─── Bottom Footer: Settings & Profile ────────────────────────── */}
      <div className="p-2 border-t border-[var(--border-subtle)] space-y-1 flex-shrink-0 bg-[var(--bg-sidebar)]">
        {/* Settings button */}
        <button
          className={clsx(
            'nav-item w-full text-left group',
            location.pathname === '/settings' && 'active',
            collapsed && 'justify-center px-0'
          )}
          onClick={() => navigate('/settings')}
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings className={clsx(
            'w-4 h-4 flex-shrink-0 transition-colors',
            location.pathname === '/settings' ? 'text-[#FFE500]' : 'text-zinc-400 group-hover:text-white'
          )} />
          {!collapsed && <span className="flex-1 truncate">Settings</span>}
        </button>

        {/* User Account / Guest Status */}
        {user ? (
          <div className={clsx('flex items-center gap-2 p-1.5 rounded-xl bg-zinc-900 border border-[#27272A]', collapsed ? 'justify-center' : '')}>
            <div className="w-6 h-6 rounded-lg bg-[#FFE500] text-black flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-sm">
              {user.display_name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate leading-tight text-white">{user.display_name || user.username}</p>
                <p className="text-[10px] text-zinc-400 truncate">@{user.username}</p>
              </div>
            )}
          </div>
        ) : isGuest ? (
          <div className={clsx('flex items-center gap-2 p-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20', collapsed ? 'justify-center' : '')}>
            <Laptop className="w-4 h-4 flex-shrink-0 text-amber-400" />
            {!collapsed && (
              <div className="flex-1 min-w-0 text-[11px] font-medium leading-tight">
                Guest Mode (Local)
              </div>
            )}
          </div>
        ) : (
          <button
            className={clsx('nav-item w-full text-left text-xs py-2', collapsed && 'justify-center')}
            onClick={() => navigate('/settings')}
          >
            <LogIn className="w-4 h-4 flex-shrink-0 text-[#FFE500]" />
            {!collapsed && <span>Sign In / Sync</span>}
          </button>
        )}

        {/* Collapse toggle */}
        <button
          className="w-full flex items-center justify-center h-6 text-zinc-500 hover:text-white transition-colors rounded-lg hover:bg-white/5"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>
    </motion.aside>
  );
}

// ─── Header Top Bar ───────────────────────────────────────────────────────────
function TopBar() {
  const {
    searchQuery, setSearchQuery,
    sortBy, setSortBy
  } = useNotesStore();
  const { user, settings, updateSettings, logout } = useAuthStore();
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setShowSortMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Toggle Theme (Day / Night Mode)
  const toggleTheme = () => {
    const currentTheme = settings?.theme === 'light' ? 'light' : 'dark';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(nextTheme);
    try {
      localStorage.setItem('stiki_theme', nextTheme);
    } catch {}
    toast.success(`Switched to ${nextTheme === 'dark' ? 'Night (Dark)' : 'Day (Light)'} Mode`);
  };

  return (
    <header className="flex items-center justify-between px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] flex-shrink-0 gap-4">
      {/* Left: Search input */}
      <div className="flex items-center gap-2 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="search"
            placeholder="Search notes, tags, checklists... (Ctrl+F)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-[var(--text-main)] placeholder:text-zinc-500 outline-none focus:border-[#FFE500] focus:ring-1 focus:ring-[#FFE500] transition-colors"
          />
        </div>
      </div>

      {/* Right: Sort & Controls */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Sort dropdown */}
        <div className="relative" ref={sortMenuRef}>
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            title="Sort Notes"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-main)] hover:opacity-80 hover:bg-white/5 transition-all shadow-sm"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#FFE500]" />
            <span>Sort</span>
          </button>
          {showSortMenu && (
            <div className="absolute right-0 top-10 z-50 p-1.5 bg-[#181818] border border-[#27272A] rounded-2xl shadow-2xl w-48 text-xs space-y-1">
              {[
                { id: 'updated', label: 'Recently Edited', icon: '🕒' },
                { id: 'created', label: 'Creation Date', icon: '📅' },
                { id: 'urgency', label: 'Urgency / Due Date', icon: '⚡' },
                { id: 'title', label: 'Alphabetical (A → Z)', icon: '🔤' },
                { id: 'alpha-desc', label: 'Alphabetical (Z → A)', icon: '🔡' },
                { id: 'color', label: 'Color Grouping', icon: '🎨' },
                { id: 'type', label: 'Note Type', icon: '📌' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => { setSortBy(opt.id as any); setShowSortMenu(false); }}
                  className={clsx(
                    'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors',
                    sortBy === opt.id
                      ? 'bg-[#FFE500]/15 text-[#FFE500] font-bold'
                      : 'text-zinc-300 hover:bg-white/10'
                  )}
                >
                  <span className="text-sm">{opt.icon}</span>
                  <span className="flex-1 truncate">{opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${settings?.theme === 'light' ? 'Night (Dark)' : 'Day (Light)'} Mode`}
          className="w-8 h-8 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-main)] hover:opacity-80 hover:bg-black/5 transition-colors"
        >
          {settings?.theme === 'light' ? <Moon className="w-4 h-4 text-amber-300" /> : <Sun className="w-4 h-4 text-amber-400" />}
        </button>

        {/* User profile dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-white/5 border border-transparent hover:border-[#27272A] transition-all"
          >
            <div className="w-7 h-7 rounded-lg bg-[#FFE500] text-black flex items-center justify-center font-bold text-xs shadow-sm border border-yellow-300">
              {user?.display_name?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || 'G'}
            </div>
          </button>
          {showUserMenu && (
            <div className="absolute right-0 top-10 z-50 p-3 bg-[#181818] border border-[#27272A] rounded-2xl shadow-2xl w-56 text-xs space-y-2">
              <div className="border-b border-white/10 pb-2">
                <p className="font-semibold text-white truncate">{user?.display_name || user?.username || 'Guest User'}</p>
                <p className="text-[11px] text-zinc-400 truncate">{user?.email || 'Local Offline Mode'}</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 py-1">
                  <span>Cloud Sync</span>
                  <span className="font-semibold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Ready
                  </span>
                </div>
              </div>

              <div className="border-t border-white/10 pt-2 space-y-1">
                {user ? (
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); toast.success('Signed out'); }}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-red-400 hover:bg-red-500/10 flex items-center gap-2 font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                ) : (
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); }}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-[#FFE500] hover:bg-[#FFE500]/10 flex items-center gap-2 font-medium"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Sign In / Sign Up
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// ─── Main Layout Component ────────────────────────────────────────────────────
export function MainLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { settings } = useAuthStore();

  // Apply theme class to document
  useEffect(() => {
    const theme = settings?.theme || 'dark';
    document.documentElement.classList.remove('dark', 'light');
    if (theme === 'system') {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.add(isDark ? 'dark' : 'light');
    } else {
      document.documentElement.classList.add(theme);
    }
  }, [settings?.theme]);

  return (
    <div className="flex flex-col h-screen text-[var(--text-main)] overflow-hidden app-background" style={{ backgroundColor: 'var(--bg-page)' }}>
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
        <div className="flex flex-col flex-1 overflow-hidden min-w-0">
          <TopBar />
          <main className="flex-1 overflow-auto" style={{ backgroundColor: 'var(--bg-page)' }}>
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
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
