import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Monitor, StickyNote, Users, Share2, Send, CheckSquare,
  UserPlus, Archive, Settings, Search, Plus, ChevronLeft,
  ChevronRight, LogIn, Bell, Trash2, Sun, Moon, Laptop,
  CheckCircle2, LogOut, Palette, ArrowUpDown, Sparkles
} from 'lucide-react';
import clsx from 'clsx';
import { useNotesStore } from '../store/notesStore';
import { useAuthStore } from '../store/authStore';
import { notesApi } from '../lib/electron';
import toast from 'react-hot-toast';
import type { NavSection } from '../types';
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

  const handleNewNote = useCallback(async () => {
    try {
      const note = await notesApi.create({});
      if (note) {
        addNote(note);
        await loadNotes();
        toast.success('Note placed on your desktop!');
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
      className="flex flex-col h-full border-r border-[#222222] bg-[#0E0E0E] flex-shrink-0 select-none overflow-hidden"
      animate={{ width: collapsed ? 64 : 225 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* ─── Top "+ New Note" action ───────────────────────────────────── */}
      <div className={clsx('p-3 flex-shrink-0', collapsed ? 'flex justify-center' : '')}>
        <motion.button
          className={clsx(
            'w-full flex items-center gap-2 font-bold bg-[#FFE500] hover:bg-[#F2D900] active:scale-[0.98] text-black shadow-sm transition-all',
            collapsed ? 'w-10 h-10 p-0 justify-center rounded-xl' : 'py-2 px-3.5 rounded-xl text-xs'
          )}
          onClick={handleNewNote}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          aria-label="Create new note"
          title="Create New Sticky Note (Ctrl+Shift+N)"
        >
          <Plus className="w-4 h-4 flex-shrink-0 text-black stroke-[2.5]" />
          {!collapsed && <span>New Note</span>}
        </motion.button>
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
      <div className="p-2 border-t border-[#222222] space-y-1 flex-shrink-0 bg-[#0E0E0E]">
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
    filterColor, setFilterColor,
    sortBy, setSortBy
  } = useNotesStore();
  const { user, settings, updateSettings, logout } = useAuthStore();
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const colorMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Toggle Theme
  const toggleTheme = () => {
    const currentTheme = settings?.theme || 'dark';
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(nextTheme);
  };

  return (
    <header className="flex items-center justify-between px-6 py-2.5 border-b border-[#222222] bg-[#111111] flex-shrink-0 gap-4">
      {/* Left: Search input */}
      <div className="flex items-center gap-2 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="search"
            placeholder="Search notes, tags, checklists... (Ctrl+F)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#FFE500] focus:ring-1 focus:ring-[#FFE500] transition-colors"
          />
        </div>
      </div>

      {/* Right: Filters & Controls */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Color filter */}
        <div className="relative" ref={colorMenuRef}>
          <button
            onClick={() => setShowColorMenu(!showColorMenu)}
            title="Filter by Color"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all',
              filterColor ? 'border-[#FFE500] bg-[#FFE500]/10 text-white' : 'border-[#27272A] text-zinc-400 hover:text-white hover:bg-white/5'
            )}
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{filterColor ? 'Color Filter' : 'Colors'}</span>
          </button>
          {showColorMenu && (
            <div className="absolute right-0 top-9 z-50 p-2.5 bg-[#181818] border border-[#27272A] rounded-2xl shadow-2xl flex flex-wrap gap-1.5 w-48">
              <button
                onClick={() => { setFilterColor(null); setShowColorMenu(false); }}
                className={clsx('w-full text-left text-xs px-2 py-1.5 rounded-lg hover:bg-white/10 text-zinc-300', !filterColor && 'font-bold text-[#FFE500]')}
              >
                All Colors
              </button>
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => { setFilterColor(c.value); setShowColorMenu(false); }}
                  className="w-7 h-7 rounded-lg border border-black/20 hover:scale-110 transition-transform shadow-sm"
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sort order */}
        <div className="relative">
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            title="Sort Notes"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#27272A] text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline capitalize">{sortBy}</span>
          </button>
          {showSortMenu && (
            <div className="absolute right-0 top-9 z-50 p-1.5 bg-[#181818] border border-[#27272A] rounded-xl shadow-2xl w-40 text-xs space-y-0.5">
              {(['updated', 'created', 'title', 'color'] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => { setSortBy(opt); setShowSortMenu(false); }}
                  className={clsx(
                    'w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/10 capitalize transition-colors',
                    sortBy === opt ? 'text-[#FFE500] font-bold' : 'text-zinc-300'
                  )}
                >
                  {opt === 'updated' ? 'Recently Edited' : opt === 'created' ? 'Creation Date' : opt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${settings?.theme === 'light' ? 'Dark' : 'Light'} Mode`}
          className="w-8 h-8 rounded-xl border border-[#27272A] flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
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
    <div className="flex flex-col h-screen bg-[#0A0A0A] text-white overflow-hidden app-background">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
        <div className="flex flex-col flex-1 overflow-hidden min-w-0">
          <TopBar />
          <main className="flex-1 overflow-auto bg-[#0A0A0A]">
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
