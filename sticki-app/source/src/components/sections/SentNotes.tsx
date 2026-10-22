import { motion } from 'framer-motion';
import { Send, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export function SentNotes() {
  const sent: unknown[] = [];

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Send className="w-6 h-6 text-primary" />
            Sent Notes
          </h1>
          <p className="text-muted text-sm mt-1">Track delivery of notes you've sent</p>
        </div>
      </div>

      {sent.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4 animate-float">✈️</div>
          <h2 className="text-xl font-display font-semibold mb-2">No sent notes yet</h2>
          <p className="text-muted text-sm mb-6 max-w-xs">
            Share a note with a friend and track its delivery status here.
          </p>
          <div className="glass rounded-2xl p-4 max-w-sm text-left space-y-3">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Delivery states</p>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 rounded-full bg-yellow-400" />
              <p className="text-muted">Draft — not sent yet</p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <p className="text-muted">Sending — in transit</p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 className="w-3 h-3 text-green-400" />
              <p className="text-muted">Delivered — recipient has received it</p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <AlertCircle className="w-3 h-3 text-orange-400" />
              <p className="text-muted">Pending approval — recipient reviews first</p>
            </div>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
