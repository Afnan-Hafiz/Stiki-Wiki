import { motion } from 'framer-motion';
import { Sparkles, Monitor, Share2, Zap } from 'lucide-react';

interface WelcomeScreenProps {
  onComplete: () => void;
}

export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  return (
    <div className="h-screen flex flex-col items-center justify-center onboarding-gradient px-8 text-center">
      {/* Logo */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mb-8"
      >
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-note-yellow to-note-peach shadow-note flex items-center justify-center text-5xl mb-4 mx-auto animate-float">
          📝
        </div>
        <h1 className="text-5xl font-display font-bold gradient-text mb-2">Stiki-Wiki</h1>
        <p className="text-muted text-lg">Your digital desktop, beautifully organized</p>
      </motion.div>

      {/* Features */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="grid grid-cols-3 gap-6 mb-10 max-w-lg"
      >
        {[
          { icon: Monitor, title: 'On your desktop', desc: 'Notes live right on your wallpaper' },
          { icon: Share2, title: 'Share & collaborate', desc: 'Send notes to friends & teams' },
          { icon: Zap, title: 'Always fast', desc: 'Works offline, syncs when online' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glass rounded-2xl p-4 text-center">
            <Icon className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="font-semibold text-sm mb-1">{title}</p>
            <p className="text-xs text-muted">{desc}</p>
          </div>
        ))}
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="flex flex-col gap-3 w-full max-w-xs"
      >
        <button
          className="btn-primary w-full py-3 text-base gap-2"
          onClick={onComplete}
        >
          <Sparkles className="w-5 h-5" />
          Start locally — create my first note
        </button>
        <button
          className="btn-ghost w-full py-3 text-base"
          onClick={onComplete}
        >
          Create an account to sync & share
        </button>
        <p className="text-xs text-muted mt-2">
          No account needed to get started. You can always sign up later.
        </p>
      </motion.div>
    </div>
  );
}
