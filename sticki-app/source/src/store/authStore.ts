import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AppSettings } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  accessToken: string | null;
  settings: Partial<AppSettings>;

  setUser: (user: User | null, accessToken?: string | null) => void;
  setGuestMode: (guest: boolean) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isGuest: false,
      accessToken: null,
      settings: {
        theme: 'dark',
        incoming_notes: 'friends_only',
        notifications_enabled: 'true',
        default_color: '#FFF3A3',
        default_font: 'sans',
        auto_start: 'false',
        global_shortcut: 'CommandOrControl+Shift+N',
      },

      setUser: (user, accessToken = null) =>
        set({ user, isAuthenticated: !!user, isGuest: false, accessToken }),

      setGuestMode: (guest) =>
        set({ isGuest: guest, isAuthenticated: false, user: null, accessToken: null }),

      updateSettings: (settings) =>
        set((state) => ({ settings: { ...state.settings, ...settings } })),

      logout: () =>
        set({ user: null, isAuthenticated: false, isGuest: false, accessToken: null }),
    }),
    {
      name: 'sticki-auth-neon',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isGuest: state.isGuest,
        accessToken: state.accessToken,
        settings: state.settings,
      }),
    }
  )
);
