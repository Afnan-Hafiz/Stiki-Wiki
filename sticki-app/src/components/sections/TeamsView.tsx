import { motion } from 'framer-motion';
import { Users, Plus, Crown, Shield, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export function TeamsView() {
  const { user } = useAuthStore();

  return (
    <div className="flex flex-col h-full p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            Teams
          </h1>
          <p className="text-muted text-sm mt-1">Collaborate with your team on shared notes</p>
        </div>
        {user && (
          <button className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            Create Team
          </button>
        )}
      </div>

      {!user ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4 animate-float">🏢</div>
          <h2 className="text-xl font-display font-semibold mb-2">Teams require an account</h2>
          <p className="text-muted text-sm mb-6 max-w-xs">
            Sign in to create teams and collaborate with others on shared notes.
          </p>
          <div className="glass rounded-2xl p-4 max-w-sm text-left space-y-3 mb-6">
            <p className="text-xs font-medium text-muted uppercase">Team roles</p>
            {[
              { icon: Crown, role: 'Owner', desc: 'Full control, manage members' },
              { icon: Shield, role: 'Admin', desc: 'Manage notes and members' },
              { icon: User, role: 'Member', desc: 'View and contribute to shared notes' },
            ].map(({ icon: Icon, role, desc }) => (
              <div key={role} className="flex items-center gap-3 text-sm">
                <Icon className="w-4 h-4 text-primary flex-shrink-0" />
                <div>
                  <span className="font-medium">{role}</span>
                  <span className="text-muted ml-2">— {desc}</span>
                </div>
              </div>
            ))}
          </div>
          <a href="#/settings" className="btn-primary">Sign In</a>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 flex flex-col items-center justify-center text-center"
        >
          <div className="text-6xl mb-4 animate-float">🏢</div>
          <h2 className="text-xl font-display font-semibold mb-2">No teams yet</h2>
          <p className="text-muted text-sm mb-6 max-w-xs">
            Create a team to share notes with a group of people.
          </p>
          <button className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            Create your first team
          </button>
        </motion.div>
      )}
    </div>
  );
}
