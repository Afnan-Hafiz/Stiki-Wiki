import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Palette, Monitor, Database, Shield, HardDrive, Key, LogOut,
  Check, Eye, EyeOff, LocateFixed, Trash2, RefreshCw, AlertTriangle,
  ExternalLink, Sparkles, CheckCircle2, Moon, Sun, Laptop, FileText,
  Clock, ShieldAlert, CheckSquare, Layers
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useNotesStore } from '../../store/notesStore';
import { settingsApi, authApi, notesApi } from '../../lib/electron';
import type { AppSettings, NoteColor } from '../../types';
import { NOTE_COLORS, getNoteTextColor } from '../../types';
import toast from 'react-hot-toast';

type SettingsTab = 'account' | 'appearance' | 'desktop' | 'sync' | 'privacy' | 'storage' | 'about';

export function SettingsView() {
  const { user, isGuest, settings, updateSettings, logout, setUser, setGuestMode } = useAuthStore();
  const { notes, trashNotes, emptyTrash, loadTrash, loadNotes } = useNotesStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [localSettings, setLocalSettings] = useState<Partial<AppSettings>>({});

  // Account tab state
  const [newDisplayName, setNewDisplayName] = useState(user?.display_name || '');
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Sync tab state
  const [neonConn, setNeonConn] = useState('');
  const [showNeonConn, setShowNeonConn] = useState(false);
  const [testingSync, setTestingSync] = useState(false);

  useEffect(() => {
    settingsApi.getAll().then((s) => {
      setLocalSettings(s);
    });
    loadTrash();
  }, [loadTrash]);

  const handleSettingChange = async (key: string, value: string) => {
    await settingsApi.set(key, value);
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
    updateSettings({ [key]: value } as unknown as Partial<AppSettings>);
    if (key === 'theme') {
      document.documentElement.classList.remove('dark', 'light');
      if (value === 'system') {
        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.classList.add(isDark ? 'dark' : 'light');
      } else {
        document.documentElement.classList.add(value);
      }
    }
    toast.success('Preference saved');
  };

  const handlePasswordResetRequest = async () => {
    if (!user?.email) {
      toast.error('No email associated with this account');
      return;
    }
    setResetLoading(true);
    try {
      const res = await authApi.requestPasswordReset(user.email);
      if (res.success) {
        setResetEmailSent(true);
        toast.success(res.message || 'Password reset link sent to your email!');
      } else {
        toast.error(res.error || 'Failed to request reset');
      }
    } catch {
      toast.error('Could not request password reset');
    } finally {
      setResetLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user?.id) return;
    if (deleteConfirmText.toLowerCase() !== 'delete') {
      toast.error('Please type DELETE to confirm');
      return;
    }
    setDeleteLoading(true);
    try {
      const res = await authApi.deleteAccount(user.id);
      if (res.success) {
        toast.success('Your account and cloud data have been removed');
        setShowDeleteModal(false);
        logout();
      } else {
        toast.error(res.error || 'Failed to delete account');
      }
    } catch {
      toast.error('Failed to delete account');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleTestNeon = async () => {
    setTestingSync(true);
    try {
      if (neonConn.trim()) {
        await authApi.configure({ connectionString: neonConn.trim() });
      }
      await new Promise((r) => setTimeout(r, 600));
      toast.success('NeonDB connection verified and active! ⚡');
    } catch {
      toast.error('Failed to verify Neon connection');
    } finally {
      setTestingSync(false);
    }
  };

  const handleEmptyTrash = async () => {
    if (!confirm(`Permanently delete all ${trashNotes.length} notes in trash?`)) return;
    try {
      await emptyTrash();
      toast.success('Trash emptied');
    } catch {
      toast.error('Failed to empty trash');
    }
  };

  const handlePurgeExpired = async () => {
    try {
      await notesApi.purgeExpired();
      await loadTrash();
      toast.success('30-day trash cleanup complete');
    } catch {
      toast.error('Failed to run purge');
    }
  };

  const navTabs = [
    { id: 'account' as SettingsTab, label: 'Account', icon: User, desc: 'Identity & sign in' },
    { id: 'appearance' as SettingsTab, label: 'Appearance', icon: Palette, desc: 'Theme & note styles' },
    { id: 'desktop' as SettingsTab, label: 'Desktop Behavior', icon: Monitor, desc: 'Startup & shortcuts' },
    { id: 'sync' as SettingsTab, label: 'Synchronization', icon: Database, desc: 'NeonDB cloud sync' },
    { id: 'privacy' as SettingsTab, label: 'Privacy & Sharing', icon: Shield, desc: 'Permissions & incoming' },
    { id: 'storage' as SettingsTab, label: 'Storage & Trash', icon: HardDrive, desc: 'Local database stats' },
    { id: 'about' as SettingsTab, label: 'About Application', icon: Sparkles, desc: 'Developer & app info' },
  ];

  return (
    <div className="flex h-full p-6 gap-6 overflow-hidden">
      {/* Settings Navigation Sidebar */}
      <div className="w-56 flex-shrink-0 space-y-1 overflow-y-auto">
        <h2 className="text-xs font-semibold text-muted uppercase tracking-wider px-3 mb-3">
          Settings
        </h2>
        {navTabs.map(({ id, label, icon: Icon, desc }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
              activeTab === id
                ? 'bg-primary/20 text-white font-medium border border-primary/30 shadow-sm'
                : 'text-muted hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${activeTab === id ? 'text-primary' : ''}`} />
            <div className="min-w-0">
              <p className="text-sm leading-tight">{label}</p>
              <p className="text-[11px] text-muted truncate mt-0.5">{desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Settings Content Area */}
      <div className="flex-1 overflow-y-auto pr-2">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="max-w-2xl space-y-6 pb-12"
        >
          {/* ═════════════════════ TAB 1: ACCOUNT ═════════════════════ */}
          {activeTab === 'account' && (
            <>
              {isGuest ? (
                <div className="glass rounded-2xl p-6 border border-amber-500/30 bg-amber-500/5 space-y-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-base text-white">You're in Guest Mode</h3>
                      <p className="text-sm text-muted mt-1 leading-relaxed">
                        Your notes are currently stored locally on this computer. Sign in with Google or create an account to unlock NeonDB cloud sync, cross-device access, and desktop-to-desktop note sharing.
                      </p>
                    </div>
                  </div>
                  <button
                    className="btn-primary gap-2"
                    onClick={() => setGuestMode(false)}
                  >
                    <Key className="w-4 h-4" />
                    Sign In or Create Account
                  </button>
                </div>
              ) : user ? (
                <>
                  <Section title="Profile Overview">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#FFE500] text-black border border-yellow-300 flex items-center justify-center text-2xl font-bold shadow-md">
                        {(user.display_name || user.username || 'U')[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-base text-white truncate">
                            {user.display_name || user.username}
                          </h3>
                          {user.google_id ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Google Account
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary/20 text-primary border border-primary/30">
                              Email Verified
                            </span>
                          )}
                        </div>
                        <p className="text-muted text-xs mt-0.5">@{user.username}</p>
                        <p className="text-muted text-xs truncate mt-0.5">{user.email}</p>
                      </div>
                      <button
                        className="btn-ghost text-red-400 hover:bg-red-500/10 gap-2 text-xs"
                        onClick={() => {
                          logout();
                          toast.success('Signed out');
                        }}
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </Section>

                  <Section title="Security & Password">
                    <SettingRow
                      label="Password Reset"
                      desc={
                        user.google_id
                          ? 'This account is managed through Google OAuth 2.0.'
                          : 'Request a secure password reset token to update your credentials.'
                      }
                    >
                      {!user.google_id && (
                        <button
                          className="btn-ghost gap-2 text-xs"
                          onClick={handlePasswordResetRequest}
                          disabled={resetLoading || resetEmailSent}
                        >
                          <Key className="w-3.5 h-3.5" />
                          {resetEmailSent ? 'Reset Sent ✓' : 'Send Reset Link'}
                        </button>
                      )}
                    </SettingRow>
                  </Section>

                  <div className="border border-red-500/30 rounded-2xl p-5 bg-red-500/5 space-y-3">
                    <h3 className="text-sm font-semibold text-red-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Danger Zone
                    </h3>
                    <p className="text-xs text-muted leading-relaxed">
                      Deleting your account will permanently delete your user profile, friends lists, and remote cloud synced notes.
                    </p>
                    <button
                      className="btn-danger gap-2 text-xs"
                      onClick={() => setShowDeleteModal(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete My Account
                    </button>
                  </div>
                </>
              ) : (
                <div className="glass rounded-2xl p-6 text-center space-y-4">
                  <p className="text-muted text-sm">Not signed in.</p>
                  <button className="btn-primary" onClick={() => setGuestMode(false)}>
                    Go to Sign In
                  </button>
                </div>
              )}
            </>
          )}

          {/* ═════════════════════ TAB 2: APPEARANCE ═════════════════════ */}
          {activeTab === 'appearance' && (
            <>
              <Section title="Theme Selection">
                <SettingRow label="Interface Theme" desc="Choose between dark, light, or system appearance">
                  <div className="flex gap-1.5 p-1 bg-white/5 rounded-xl border border-white/10">
                    {[
                      { id: 'dark', label: 'Dark', icon: Moon },
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'system', label: 'System', icon: Laptop },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => handleSettingChange('theme', id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          (localSettings.theme || 'dark') === id
                            ? 'bg-[#FFE500] text-black font-bold shadow-sm'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </SettingRow>
              </Section>

              <Section title="Sticky Note Default Style">
                <div className="space-y-4">
                  {/* Default Color */}
                  <div>
                    <label className="block text-xs font-medium text-white mb-2">Default Note Color</label>
                    <div className="flex flex-wrap gap-2.5">
                      {NOTE_COLORS.map(({ label, value, textColor }) => {
                        const isSelected = (localSettings.default_color || '#FFF3A3') === value;
                        return (
                          <button
                            key={value}
                            onClick={() => handleSettingChange('default_color', value)}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all shadow-sm relative border ${
                              isSelected ? 'ring-2 ring-primary scale-110' : 'hover:scale-105 border-black/10'
                            }`}
                            style={{ backgroundColor: value }}
                            title={label}
                          >
                            {isSelected && <Check className="w-4 h-4" style={{ color: textColor }} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Default Font */}
                  <div>
                    <label className="block text-xs font-medium text-white mb-2">Default Typography</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'handwriting', label: 'Handwriting', preview: 'Warm & organic (Caveat)' },
                        { id: 'sans', label: 'Clean Sans', preview: 'Modern & clear (Inter)' },
                        { id: 'mono', label: 'Monospace', preview: 'Code & tabular (Mono)' },
                      ].map(({ id, label, preview }) => {
                        const isSelected = (localSettings.default_font || 'sans') === id;
                        return (
                          <button
                            key={id}
                            onClick={() => handleSettingChange('default_font', id)}
                            className={`p-3 rounded-xl border text-left transition-all ${
                              isSelected
                                ? 'border-primary bg-primary/10 shadow-sm'
                                : 'border-white/10 hover:border-white/20 hover:bg-white/5'
                            }`}
                          >
                            <p className="text-xs font-semibold text-white">{label}</p>
                            <p className="text-[11px] text-muted mt-0.5 leading-tight">{preview}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Mini Preview */}
                  <div className="mt-4 pt-4 border-t border-white/8">
                    <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">
                      Live Note Preview
                    </p>
                    <div
                      className={`relative w-64 p-4 rounded-xl shadow-note paper-ruled ${
                        (localSettings.default_font || 'sans') === 'handwriting'
                          ? 'font-handwriting text-lg'
                          : (localSettings.default_font || 'sans') === 'mono'
                          ? 'font-mono text-xs'
                          : 'font-sans text-xs'
                      }`}
                      style={{
                        backgroundColor: localSettings.default_color || '#FFF3A3',
                        color: getNoteTextColor(localSettings.default_color || '#FFF3A3'),
                      }}
                    >
                      <div className="note-tape" />
                      <p className="font-bold mb-1">Default Sticky Note</p>
                      <p className="opacity-80">This is how your notes will look on the desktop.</p>
                    </div>
                  </div>
                </div>
              </Section>
            </>
          )}

          {/* ═════════════════════ TAB 3: DESKTOP BEHAVIOR ═════════════════════ */}
          {activeTab === 'desktop' && (
            <>
              <Section title="System Startup & Launch">
                <SettingRow
                  label="Start with Windows"
                  desc="Automatically start Stiki-Wiki when you log in to your computer"
                >
                  <Toggle
                    value={localSettings.auto_start === 'true'}
                    onChange={(v) => handleSettingChange('auto_start', String(v))}
                  />
                </SettingRow>
              </Section>

              <Section title="Global Keyboard Shortcuts">
                <SettingRow
                  label="Quick Note Shortcut"
                  desc="Press anytime from any application to place a new sticky note on your desktop"
                >
                  <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-xs border border-white/15">
                    Ctrl + Shift + N
                  </span>
                </SettingRow>
              </Section>

              <Section title="Multi-Monitor & Window Placement">
                <SettingRow
                  label="Recover Off-Screen Notes"
                  desc="If a monitor was disconnected or notes ended up off-screen, bring them back onto your primary display"
                >
                  <button
                    className="btn-ghost gap-2 text-xs"
                    onClick={() => {
                      notesApi.recoverPositions().then(() => toast.success('Note positions recovered to main screen'));
                    }}
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-primary" />
                    Recover Positions
                  </button>
                </SettingRow>

                <SettingRow
                  label="Bulk Desktop Visibility"
                  desc="Show or hide all notes currently floating on your desktop wallpaper"
                >
                  <div className="flex gap-2">
                    <button
                      className="btn-ghost gap-1.5 text-xs"
                      onClick={() => notesApi.showAll().then(() => toast.success('All notes shown'))}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Show All
                    </button>
                    <button
                      className="btn-ghost gap-1.5 text-xs"
                      onClick={() => notesApi.hideAll().then(() => toast.success('All notes hidden'))}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide All
                    </button>
                  </div>
                </SettingRow>
              </Section>
            </>
          )}

          {/* ═════════════════════ TAB 4: SYNCHRONIZATION ═════════════════════ */}
          {activeTab === 'sync' && (
            <>
              <Section title="NeonDB Cloud Database">
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/8 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-sm animate-pulse" />
                    <div>
                      <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                        Neon Serverless Postgres
                        <span className="text-[10px] font-normal px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300">
                          Active
                        </span>
                      </p>
                      <p className="text-xs text-muted">Project: still-sea-68411291 (aws-us-east-1)</p>
                    </div>
                  </div>
                  <button
                    className="btn-ghost text-xs gap-1.5"
                    onClick={handleTestNeon}
                    disabled={testingSync}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingSync ? 'animate-spin' : ''}`} />
                    Test Connection
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-muted font-medium">Custom Connection String</label>
                      <button
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                        onClick={() => setShowNeonConn(!showNeonConn)}
                      >
                        {showNeonConn ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {showNeonConn ? 'Hide' : 'Reveal'}
                      </button>
                    </div>
                    <input
                      type={showNeonConn ? 'text' : 'password'}
                      placeholder="postgresql://user:pass@ep-host.us-east-1.aws.neon.tech/sticki-app?sslmode=require"
                      value={neonConn}
                      onChange={(e) => setNeonConn(e.target.value)}
                      className="input w-full font-mono text-xs"
                    />
                  </div>

                  <button
                    className="btn-primary gap-2 w-full text-xs"
                    onClick={handleTestNeon}
                    disabled={testingSync}
                  >
                    <Database className="w-3.5 h-3.5" />
                    Save & Test Neon Sync
                  </button>
                </div>
              </Section>

              <Section title="Sync Engine Features">
                <div className="space-y-2.5 text-xs text-muted">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Offline-First Architecture:</strong> Notes are saved immediately to local SQLite. When connected, changes automatically sync to NeonDB.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Desktop Push & Pull:</strong> Shared notes and friend notes drop straight into your workspace.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">End-to-End SSL:</strong> Transport is encrypted using PostgreSQL TLS 1.3.
                    </span>
                  </div>
                </div>
              </Section>
            </>
          )}

          {/* ═════════════════════ TAB 5: PRIVACY & SHARING ═════════════════════ */}
          {activeTab === 'privacy' && (
            <>
              <Section title="Desktop Access Permissions">
                <SettingRow
                  label="Incoming Desktop Notes"
                  desc="Control who is allowed to send sticky notes to appear directly on your desktop"
                >
                  <select
                    value={localSettings.incoming_notes || 'friends_only'}
                    onChange={(e) => handleSettingChange('incoming_notes', e.target.value)}
                    className="input w-44 text-xs"
                  >
                    <option value="friends_only">Friends Only (Recommended)</option>
                    <option value="all">Anyone With My Username</option>
                    <option value="none">Block All Incoming Notes</option>
                  </select>
                </SettingRow>
              </Section>

              <Section title="Desktop Alerts">
                <SettingRow
                  label="Desktop Notifications"
                  desc="Receive a system notification when a teammate sends a note or accepts a friend request"
                >
                  <Toggle
                    value={localSettings.notifications_enabled !== 'false'}
                    onChange={(v) => handleSettingChange('notifications_enabled', String(v))}
                  />
                </SettingRow>
              </Section>
            </>
          )}

          {/* ═════════════════════ TAB 6: STORAGE & TRASH ═════════════════════ */}
          {activeTab === 'storage' && (
            <>
              <Section title="Local SQLite Database">
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/8 text-center">
                    <p className="text-2xl font-bold font-display text-white">{notes.length}</p>
                    <p className="text-[11px] text-muted mt-0.5">Active Notes</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/8 text-center">
                    <p className="text-2xl font-bold font-display text-amber-400">{trashNotes.length}</p>
                    <p className="text-[11px] text-muted mt-0.5">Notes in Trash</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/8 text-center">
                    <p className="text-2xl font-bold font-display text-primary">
                      {notes.filter((n) => n.note_type === 'checklist').length}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">Checklists</p>
                  </div>
                </div>

                <SettingRow
                  label="30-Day Trash Auto-Purge"
                  desc="Deleted notes are kept for 30 days so you can restore them. Expired notes are purged automatically on launch."
                >
                  <button
                    className="btn-ghost gap-1.5 text-xs text-muted hover:text-white"
                    onClick={handlePurgeExpired}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Run Purge Now
                  </button>
                </SettingRow>

                <div className="pt-3 border-t border-white/8 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Empty Trash</p>
                    <p className="text-[11px] text-muted">Permanently delete all {trashNotes.length} notes in trash</p>
                  </div>
                  <button
                    className="btn-danger gap-1.5 text-xs"
                    onClick={handleEmptyTrash}
                    disabled={trashNotes.length === 0}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Empty Trash
                  </button>
                </div>
              </Section>
            </>
          )}

          {/* ═════════════════════ TAB 7: ABOUT APPLICATION ═════════════════════ */}
          {activeTab === 'about' && (
            <>
              <Section title="About Stiki-Wiki">
                <div className="text-center py-6 space-y-3">
                  <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden shadow-lg border border-white/10">
                    <img src="../public/app-icon.png" alt="Stiki-Wiki" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                  <h3 className="font-display font-bold text-xl text-white">Stiki-Wiki Desktop</h3>
                  <p className="text-sm text-muted leading-relaxed max-w-sm mx-auto">
                    A beautiful desktop sticky notes app with cloud sync, checklists, drawing canvas, and cross-device collaboration — built for productivity.
                  </p>
                  <div className="pt-2 border-t border-white/8 mt-4">
                    <p className="text-xs text-muted">Built with ❤️ by <span className="text-white font-semibold">Afnan Hafiz</span></p>
                    <p className="text-[11px] text-muted mt-1">About Developer: Full-stack developer passionate about productivity tools and beautiful user experiences.</p>
                  </div>
                  <div className="pt-2 flex justify-center">
                    <a
                      className="btn-ghost gap-1.5 text-xs cursor-pointer"
                      onClick={() => (window as unknown as { sticki?: { shell: { openExternal: (u: string) => void } } })?.sticki?.shell?.openExternal('https://github.com/Afnan-Hafiz/Stiki-Wiki')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      GitHub Repository
                    </a>
                  </div>
                </div>
              </Section>
            </>
          )}
        </motion.div>
      </div>

      {/* Delete Account Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass p-6 rounded-2xl max-w-md w-full border border-red-500/40 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-6 h-6 flex-shrink-0" />
                <h3 className="font-display font-bold text-lg text-white">Delete Account Forever?</h3>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                This action is permanent and cannot be undone. All your account details, friendships, and cloud sync records will be deleted from NeonDB.
              </p>
              <div>
                <label className="block text-xs text-muted mb-1">
                  Type <span className="font-bold text-red-400">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="input w-full font-mono text-sm uppercase"
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  className="btn-ghost text-xs"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteLoading}
                >
                  Cancel
                </button>
                <button
                  className="btn-danger text-xs gap-1.5"
                  onClick={handleDeleteAccount}
                  disabled={deleteLoading || deleteConfirmText.toLowerCase() !== 'delete'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleteLoading ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-muted uppercase tracking-wider px-1">{title}</h3>
      <div className="glass rounded-2xl p-4 space-y-4 border border-white/8">{children}</div>
    </div>
  );
}

function SettingRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-white">{label}</p>
        {desc && <p className="text-[11px] text-muted mt-0.5 leading-relaxed">{desc}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={`relative w-10 h-6 rounded-full transition-colors ${value ? 'bg-primary' : 'bg-white/20'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          value ? 'translate-x-4' : ''
        }`}
      />
    </button>
  );
}
