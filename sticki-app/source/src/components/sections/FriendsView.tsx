import { motion } from 'framer-motion';
import { UserPlus, Users, Search, UserCheck, Clock, Shield } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';

export function FriendsView() {
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-primary" />
            Friends
          </h1>
          <p className="text-muted text-sm mt-1">Connect with people to share notes</p>
        </div>
        {user && (
          <button className="btn-primary gap-2">
            <UserPlus className="w-4 h-4" />
            Add Friend
          </button>
        )}
      </div>

      {!user ? (
        <SignInPrompt feature="friend requests and note sharing" />
      ) : (
        <div className="space-y-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="search"
              placeholder="Search by username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9 w-full max-w-md"
            />
          </div>

          {/* Empty state */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center text-center py-16"
          >
            <div className="text-6xl mb-4 animate-float">👥</div>
            <h2 className="text-xl font-display font-semibold mb-2">No friends yet</h2>
            <p className="text-muted text-sm mb-6 max-w-xs">
              Search for friends by username and send them a request to start sharing notes.
            </p>
            <div className="grid grid-cols-3 gap-4 max-w-md">
              {[
                { icon: UserPlus, title: 'Add friends', desc: 'Search by username' },
                { icon: UserCheck, title: 'Accept requests', desc: 'Review incoming requests' },
                { icon: Shield, title: 'Stay private', desc: 'You control who can send you notes' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="glass rounded-xl p-3 text-center">
                  <Icon className="w-5 h-5 text-primary mx-auto mb-2" />
                  <p className="text-xs font-medium mb-1">{title}</p>
                  <p className="text-xs text-muted">{desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function SignInPrompt({ feature }: { feature: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex-1 flex flex-col items-center justify-center text-center"
    >
      <div className="text-6xl mb-4">🔐</div>
      <h2 className="text-xl font-display font-semibold mb-2">Sign in to use {feature}</h2>
      <p className="text-muted text-sm mb-6 max-w-xs">
        Create a free account to unlock collaboration features. Local notes work without an account.
      </p>
      <a href="#/settings" className="btn-primary gap-2">
        <UserCheck className="w-4 h-4" />
        Create Account / Sign In
      </a>
    </motion.div>
  );
}
