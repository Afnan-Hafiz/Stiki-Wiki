import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AppSettings } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  settings: Partial<AppSettings>;

  setUser: (user: User | null, accessToken?: string | null) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      settings: {
        theme: 'dark',
        incoming_notes: 'friends_only',
        notifications_enabled: 'true',
      },

      setUser: (user, accessToken = null) =>
        set({ user, isAuthenticated: !!user, accessToken }),

      updateSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),

      logout: () =>
        set({ user: null, isAuthenticated: false, accessToken: null }),
    }),
    {
      name: 'sticki-auth-neon',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        settings: state.settings,
      }),
    }
  )
);
