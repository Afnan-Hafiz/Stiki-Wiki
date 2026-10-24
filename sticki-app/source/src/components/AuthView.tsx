import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  StickyNote, Mail, Lock, User, Eye, EyeOff,
  ArrowRight, AlertCircle, RefreshCw,
  HelpCircle, KeyRound, ArrowLeft, Laptop
} from 'lucide-react';
import clsx from 'clsx';
import { authApi } from '../lib/electron';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

type Tab = 'signin' | 'signup' | 'forgot';

export function AuthView() {
  const { setUser, setGuestMode } = useAuthStore();
  const [tab, setTab] = useState<Tab>('signin');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Forgot password flow
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [googleInstructions, setGoogleInstructions] = useState<string | null>(null);

  const clearMessages = () => {
    setErrorMsg(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.signIn({ email: email.trim(), password });
      if (res.error) {
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }
      if (res.user) {
        setUser(res.user, res.accessToken);
        toast.success(`Welcome back, ${res.user.display_name || res.user.username}!`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!email || !password || !username) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    if (username.length < 3 || username.length > 30) {
      setErrorMsg('Username must be between 3 and 30 characters.');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setErrorMsg('Username can only contain letters, numbers, and underscores.');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!agreeTerms) {
      setErrorMsg('Please accept the Terms of Service to create an account.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.signUp({
        email: email.trim(),
        username: username.trim(),
        password,
        displayName: displayName.trim() || username.trim(),
      });

      if (res.error) {
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }

      if (res.user) {
        setUser(res.user, res.accessToken);
        toast.success(`Welcome to Stiki-Wiki, ${res.user.display_name || res.user.username}! 🎉`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearMessages();
    setLoading(true);
    try {
      const res = await authApi.googleSignIn();
      if (res.configured === false) {
        setGoogleInstructions(res.instructions || 'Google OAuth is not configured in this environment.');
        return;
      }
      if (res.error) {
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }
      if (res.user) {
        setUser(res.user, res.accessToken);
        toast.success(`Signed in with Google as ${res.user.display_name}!`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google authentication failed';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!email) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.requestPasswordReset(email.trim());
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setResetSuccessMessage(res.message);
      if (res.demoToken) {
        setResetToken(res.demoToken);
        toast.success('Reset token generated! You can now set a new password.');
      } else {
        toast.success(res.message);
      }
      setResetStep(2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Reset request failed';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!resetToken.trim()) {
      setErrorMsg('Please enter the password reset token.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword({ token: resetToken.trim(), newPassword });
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      toast.success(res.message || 'Password updated! Please sign in with your new password.');
      setTab('signin');
      setPassword('');
      setResetStep(1);
      setResetToken('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Password reset failed';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#0A0A0A] text-zinc-100 select-none">
      {/* Auth Card — Clean Yellow & Black Architectural Styling */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[420px] bg-[#121212] border border-[#27272A] rounded-2xl shadow-card p-8"
      >
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#FFE500] text-black mb-3 shadow-md border border-yellow-300">
            <StickyNote className="w-6 h-6 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center justify-center gap-1">
            Stiki<span className="text-[#FFE500]">.</span>Wiki
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-medium">
            Desktop sticky notes, synchronized everywhere
          </p>
        </div>

        {/* Tab Switcher (Sign In vs Create Account) */}
        {tab !== 'forgot' && (
          <div className="flex bg-[#181818] p-1 rounded-xl mb-6 border border-[#27272A]">
            <button
              onClick={() => { setTab('signin'); clearMessages(); }}
              className={clsx(
                'flex-1 py-2 text-xs font-bold rounded-lg transition-all',
                tab === 'signin'
                  ? 'bg-[#FFE500] text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('signup'); clearMessages(); }}
              className={clsx(
                'flex-1 py-2 text-xs font-bold rounded-lg transition-all',
                tab === 'signup'
                  ? 'bg-[#FFE500] text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              )}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Error message banner */}
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-4 p-3 bg-red-950/40 border border-red-800/60 rounded-xl flex items-start gap-2.5 text-xs text-red-300"
          >
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <span className="flex-1 leading-relaxed">{errorMsg}</span>
          </motion.div>
        )}

        {/* Google OAuth instructions modal / note */}
        {googleInstructions && (
          <div className="mb-4 p-3 bg-[#181818] border border-[#FFE500]/40 rounded-xl text-xs text-zinc-200 space-y-2">
            <div className="flex items-center justify-between font-semibold text-[#FFE500]">
              <span className="flex items-center gap-1.5"><HelpCircle className="w-4 h-4" /> Google OAuth Setup</span>
              <button onClick={() => setGoogleInstructions(null)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-300">
              {googleInstructions}
            </p>
            <pre className="p-2 bg-black rounded text-[10px] text-[#FFE500] select-all font-mono border border-zinc-800">
              GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com{'\n'}
              GOOGLE_CLIENT_SECRET=your-secret
            </pre>
          </div>
        )}

        {/* ─── TAB 1: Sign In ─────────────────────────────────────────── */}
        {tab === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500] focus:ring-1 focus:ring-[#FFE500] transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-zinc-300">Password</label>
                <button
                  type="button"
                  onClick={() => { setTab('forgot'); clearMessages(); }}
                  className="text-xs text-[#FFE500] hover:underline transition-colors font-medium"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500] focus:ring-1 focus:ring-[#FFE500] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#27272A] bg-[#181818] text-[#FFE500] focus:ring-[#FFE500]"
                />
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-[#FFE500] text-black hover:bg-[#F2D900] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" /> Signing in...
                </>
              ) : (
                <>
                  Sign In <ArrowRight className="w-4 h-4 text-black" />
                </>
              )}
            </button>

            <div className="relative my-3.5 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#27272A]" /></div>
              <span className="relative bg-[#121212] px-3 text-[11px] text-zinc-500 uppercase font-semibold tracking-wider">or</span>
            </div>

            {/* Google Sign In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl border border-[#27272A] bg-[#181818] hover:bg-[#202020] text-xs font-semibold text-white transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              Continue with Google
            </button>

            {/* Offline / Guest Mode Option */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setGuestMode(true)}
                className="text-xs text-zinc-400 hover:text-[#FFE500] flex items-center justify-center gap-1.5 mx-auto transition-colors font-medium"
              >
                <Laptop className="w-3.5 h-3.5" /> Continue as Guest (Offline Mode)
              </button>
            </div>
          </form>
        )}

        {/* ─── TAB 2: Sign Up ─────────────────────────────────────────── */}
        {tab === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Display Name (optional)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Username *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500 font-mono">@</span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="username"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-9 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Password *</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-10 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirm Password *</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                />
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] text-zinc-400 leading-tight">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-[#27272A] bg-[#181818] text-[#FFE500] mt-0.5"
                />
                <span>I agree to the Terms of Service for desktop notes synchronization.</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl font-bold text-sm bg-[#FFE500] text-black hover:bg-[#F2D900] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black" /> Creating account...
                </>
              ) : (
                <>
                  Create Account <ArrowRight className="w-4 h-4 text-black" />
                </>
              )}
            </button>

            <div className="text-center pt-2 text-xs text-zinc-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setTab('signin'); clearMessages(); }}
                className="text-[#FFE500] hover:underline font-bold"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

        {/* ─── TAB 3: Forgot Password ─────────────────────────────────── */}
        {tab === 'forgot' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => { setTab('signin'); setResetStep(1); clearMessages(); }}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
            </button>

            <div className="border-b border-[#27272A] pb-3">
              <h2 className="text-base font-bold text-white">Password Recovery</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {resetStep === 1
                  ? 'Enter your account email to receive reset instructions.'
                  : 'Enter the reset token and your new password.'}
              </p>
            </div>

            {resetSuccessMessage && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-xs text-emerald-300">
                {resetSuccessMessage}
              </div>
            )}

            {resetStep === 1 ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Registered Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl font-bold text-sm bg-[#FFE500] text-black hover:bg-[#F2D900] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin text-black" /> : 'Send Reset Instructions'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleApplyReset} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Reset Token</label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Paste reset token here"
                      className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white font-mono placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="password"
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full bg-[#181818] border border-[#27272A] rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-[#FFE500]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl font-bold text-sm bg-[#FFE500] text-black hover:bg-[#F2D900] active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin text-black" /> : 'Set New Password'}
                </button>
              </form>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
