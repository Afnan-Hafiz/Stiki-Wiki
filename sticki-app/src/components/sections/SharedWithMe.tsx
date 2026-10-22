import { motion } from 'framer-motion';
import { Share2, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export function SharedWithMe() {
  // Phase 2: Will be populated from NeonDB via sync:pollIncoming IPC
  const shared: unknown[] = [];

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Share2 className="w-6 h-6 text-primary" />
            Shared With Me
          </h1>
          <p className="text-muted text-sm mt-1">Notes your friends and teams have shared</p>
        </div>
      </div>

      {shared.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4 animate-float">📬</div>
          <h2 className="text-xl font-display font-semibold mb-2">No shared notes yet</h2>
          <p className="text-muted text-sm mb-4 max-w-xs">
            When friends or teammates share notes with you, they'll appear here.
          </p>
          <div className="glass rounded-2xl p-4 max-w-sm text-left space-y-3">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">How sharing works</p>
            <div className="flex items-start gap-3 text-sm">
              <Clock className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <p className="text-muted">Notes from friends appear here and optionally on your desktop</p>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
              <p className="text-muted">Auto-display notes from trusted friends</p>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
              <p className="text-muted">Review notes from new people before displaying them</p>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-muted">Block senders you don't want to hear from</p>
            </div>
          </div>
          <p className="text-xs text-muted mt-6">
            Sign in to connect with friends and receive shared notes.
          </p>
        </motion.div>
      ) : null}
    </div>
  );
}
