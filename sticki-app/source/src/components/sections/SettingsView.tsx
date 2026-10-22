import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, User, Bell, Shield, Key, LogOut,
  LocateFixed, Info, Database, Eye, EyeOff, Loader2
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { settingsApi, authApi } from '../../lib/electron';
import type { AppSettings } from '../../types';
import toast from 'react-hot-toast';

type Tab = 'general' | 'notifications' | 'account' | 'privacy' | 'about';
type AuthMode = 'signin' | 'signup' | 'configure';

export function SettingsView() {
  const { user, settings, updateSettings, logout, setUser } = useAuthStore();
  const [localSettings, setLocalSettings] = useState<Partial<AppSettings>>({});
  const [activeTab, setActiveTab] = useState<Tab>('general');

  // Auth form state
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Neon config state
  const [neonConn, setNeonConn] = useState('');

  useEffect(() => {
    settingsApi.getAll().then((s) => {
      setLocalSettings(s);
    });
  }, []);

  const handleSettingChange = async (key: string, value: string) => {
    await settingsApi.set(key, value);
    setLocalSettings((prev) => ({ ...prev, [key]: value }));
    toast.success('Setting saved');
  };

  const handleSignIn = async () => {
    if (!email || !password) { toast.error('Please enter email and password'); return; }
    setAuthLoading(true);
    try {
      const result = await authApi.signIn({ email, password });
      if (result.error) { toast.error(result.error); return; }
      setUser(result.user as Parameters<typeof setUser>[0], result.accessToken);
      toast.success(`Welcome back, ${result.user?.display_name || result.user?.username}! 👋`);
    } catch (e) {
      toast.error('Sign in failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password || !username) { toast.error('Please fill in all required fields'); return; }
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setAuthLoading(true);
    try {
      const result = await authApi.signUp({ email, username, password, displayName: displayName || username });
      if (result.error) { toast.error(result.error); return; }
      setUser(result.user as Parameters<typeof setUser>[0], result.accessToken);
      toast.success(`Account created! Welcome, ${result.user?.display_name}! 🎉`);
    } catch (e) {
      toast.error('Sign up failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfigureNeon = async () => {
    if (!neonConn.startsWith('postgresql://')) {
      toast.error('Connection string must start with postgresql://');
      return;
    }
    await authApi.configure({ connectionString: neonConn });
    toast.success('Neon connection saved. Try signing in now.');
    setAuthMode('signin');
  };

  const tabs = [
    { id: 'general' as Tab, label: 'General', icon: Settings },
    { id: 'notifications' as Tab, label: 'Notifications', icon: Bell },
    { id: 'account' as Tab, label: 'Account', icon: User },
    { id: 'privacy' as Tab, label: 'Privacy', icon: Shield },
    { id: 'about' as Tab, label: 'About', icon: Info },
  ];

  return (
    <div className="flex h-full p-6 gap-6">
      {/* Settings sidebar */}
      <div className="w-48 flex-shrink-0 space-y-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === id ? 'bg-primary/15 text-white' : 'text-muted hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className={`w-4 h-4 ${activeTab === id ? 'text-primary' : ''}`} />
            {label}
          </button>
        ))}
      </div>

      {/* Settings content */}
      <div className="flex-1 overflow-y-auto">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
          className="max-w-xl space-y-6"
        >
          {activeTab === 'general' && (
            <>
              <Section title="Appearance">
                <SettingRow label="Theme" desc="Choose between dark and light mode">
                  <select
                    value={localSettings.theme || 'dark'}
                    onChange={(e) => handleSettingChange('theme', e.target.value)}
                    className="input w-32"
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                  </select>
                </SettingRow>
              </Section>

              <Section title="Keyboard">
                <SettingRow label="Global shortcut" desc="Create a new note from anywhere">
                  <input
                    type="text"
                    value={localSettings.global_shortcut || 'CommandOrControl+Shift+N'}
                    className="input w-48"
                    readOnly
                    aria-label="Global shortcut"
                  />
                </SettingRow>
              </Section>

              <Section title="Desktop Notes">
                <SettingRow label="Auto-start with system" desc="Launch Stiki-Wiki when you log in">
                  <Toggle
                    value={localSettings.auto_start === 'true'}
                    onChange={(v) => handleSettingChange('auto_start', String(v))}
                  />
                </SettingRow>
                <div className="mt-3">
                  <button
                    className="btn-ghost gap-2 text-sm"
                    onClick={() => import('../../lib/electron').then(m => m.notesApi.recoverPositions())}
                  >
                    <LocateFixed className="w-4 h-4" />
                    Find & recover note positions
                  </button>
                </div>
              </Section>
            </>
          )}

          {activeTab === 'notifications' && (
            <Section title="Notification Preferences">
              {[
                { key: 'notifications_enabled', label: 'Enable notifications', desc: 'System notifications for incoming notes' },
              ].map(({ key, label, desc }) => (
                <SettingRow key={key} label={label} desc={desc}>
                  <Toggle
                    value={localSettings[key as keyof AppSettings] === 'true'}
                    onChange={(v) => handleSettingChange(key, String(v))}
                  />
                </SettingRow>
              ))}
            </Section>
          )}

          {activeTab === 'account' && (
            <>
              {user ? (
                <Section title="Your Account">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-xl font-bold text-primary">
                      {(user.display_name || user.username || 'U')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold">{user.display_name}</p>
                      <p className="text-muted text-sm">@{user.username}</p>
                      <p className="text-muted text-xs">{user.email}</p>
                    </div>
                  </div>
                  <button
                    className="btn-danger gap-2"
                    onClick={() => { logout(); toast.success('Signed out'); }}
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </Section>
              ) : (
                <>
                  {/* Auth mode tabs */}
                  <div className="flex gap-2 mb-4">
                    {(['signin', 'signup', 'configure'] as AuthMode[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => setAuthMode(m)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          authMode === m ? 'bg-primary text-white' : 'text-muted hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Sign Up' : '⚙ Neon Setup'}
                      </button>
                    ))}
                  </div>

                  {authMode === 'configure' ? (
                    <Section title="NeonDB Connection">
                      <p className="text-muted text-sm mb-3">
                        Paste your Neon connection string from{' '}
                        <button className="text-primary underline" onClick={() => window.open?.('https://console.neon.tech')}>
                          console.neon.tech
                        </button>
                        . Your credentials are stored locally and never leave this device.
                      </p>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-muted mb-1">Connection String</label>
                          <input
                            type="password"
                            placeholder="postgresql://user:pass@host/db?sslmode=require"
                            value={neonConn}
                            onChange={(e) => setNeonConn(e.target.value)}
                            className="input w-full font-mono text-xs"
                            aria-label="Neon connection string"
                          />
                        </div>
                        <button className="btn-primary gap-2 w-full" onClick={handleConfigureNeon}>
                          <Database className="w-4 h-4" />
                          Save Connection
                        </button>
                      </div>
                      <p className="text-xs text-muted mt-3">
                        ✅ NeonDB is free, never pauses, and stores your data on PostgreSQL.
                      </p>
                    </Section>
                  ) : (
                    <Section title={authMode === 'signin' ? 'Sign In' : 'Create Account'}>
                      <p className="text-muted text-sm mb-4">
                        Sign in to sync notes and share with friends.
                        Your notes always work offline without an account.
                      </p>
                      <div className="space-y-3">
                        {authMode === 'signup' && (
                          <>
                            <div>
                              <label className="block text-xs text-muted mb-1">Username <span className="text-red-400">*</span></label>
                              <input type="text" placeholder="cooluser123" value={username}
                                onChange={(e) => setUsername(e.target.value)} className="input w-full" aria-label="Username" />
                            </div>
                            <div>
                              <label className="block text-xs text-muted mb-1">Display Name</label>
                              <input type="text" placeholder="Your Name" value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)} className="input w-full" aria-label="Display name" />
                            </div>
                          </>
                        )}
                        <div>
                          <label className="block text-xs text-muted mb-1">Email <span className="text-red-400">*</span></label>
                          <input type="email" placeholder="you@example.com" value={email}
                            onChange={(e) => setEmail(e.target.value)} className="input w-full" aria-label="Email" />
                        </div>
                        <div>
                          <label className="block text-xs text-muted mb-1">Password <span className="text-red-400">*</span></label>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              placeholder={authMode === 'signup' ? 'Min 8 characters' : 'Your password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && (authMode === 'signin' ? handleSignIn() : handleSignUp())}
                              className="input w-full pr-10"
                              aria-label="Password"
                            />
                            <button
                              type="button"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-white"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                        <button
                          className="btn-primary gap-2 w-full"
                          onClick={authMode === 'signin' ? handleSignIn : handleSignUp}
                          disabled={authLoading}
                        >
                          {authLoading
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <Key className="w-4 h-4" />}
                          {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                        </button>
                      </div>
                      <p className="text-xs text-muted mt-3">
                        Need a Neon connection?{' '}
                        <button className="text-primary underline" onClick={() => setAuthMode('configure')}>
                          Set it up here
                        </button>
                      </p>
                    </Section>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'privacy' && (
            <Section title="Incoming Notes">
              <SettingRow label="Who can send me notes" desc="Control who can place notes on your desktop">
                <select
                  value={localSettings.incoming_notes || 'friends_only'}
                  onChange={(e) => handleSettingChange('incoming_notes', e.target.value)}
                  className="input w-40"
                >
                  <option value="all">Anyone</option>
                  <option value="friends_only">Friends only</option>
                  <option value="none">No one</option>
                </select>
              </SettingRow>
            </Section>
          )}

          {activeTab === 'about' && (
            <Section title="About Stiki-Wiki">
              <div className="glass rounded-2xl p-6 text-center">
                <div className="text-5xl mb-3">📌</div>
                <h2 className="text-xl font-display font-bold gradient-text mb-1">Stiki-Wiki</h2>
                <p className="text-muted text-sm mb-4">Desktop Collaborative Sticky Notes</p>
                <p className="text-xs text-muted">Version 1.0.0</p>
                <p className="text-xs text-muted">Electron + React + TypeScript + NeonDB</p>
                <p className="text-xs text-muted mt-3">Built with ❤️ by Afnan Hafiz</p>
                <div className="mt-4 flex items-center justify-center gap-4">
                  <a
                    className="text-xs text-primary hover:underline cursor-pointer"
                    onClick={() => (window as any).sticki?.shell?.openExternal('https://github.com/Afnan-Hafiz')}
                  >GitHub: Afnan-Hafiz</a>
                  <span className="text-muted">·</span>
                  <a
                    className="text-xs text-primary hover:underline cursor-pointer"
                    onClick={() => (window as any).sticki?.shell?.openExternal('mailto:afnan1075@gmail.com')}
                  >afnan1075@gmail.com</a>
                </div>
              </div>
            </Section>
          )}
        </motion.div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-medium text-muted uppercase tracking-wide mb-3">{title}</h2>
      <div className="glass rounded-2xl p-4 space-y-4">{children}</div>
    </div>
  );
}

function SettingRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {desc && <p className="text-xs text-muted mt-0.5">{desc}</p>}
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
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-4' : ''}`}
      />
    </button>
  );
}
