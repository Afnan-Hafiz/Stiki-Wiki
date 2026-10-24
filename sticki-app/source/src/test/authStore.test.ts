import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from '../store/authStore';
import type { User } from '../types';

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('starts unauthenticated and not in guest mode', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isGuest).toBe(false);
  });

  it('sets user and authenticated status', () => {
    const testUser: User = {
      id: 'user_123',
      username: 'testuser',
      display_name: 'Test User',
      email: 'test@example.com',
      created_at: new Date().toISOString(),
    };
    useAuthStore.getState().setUser(testUser, 'test-jwt-token');
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.username).toBe('testuser');
    expect(state.accessToken).toBe('test-jwt-token');
    expect(state.isGuest).toBe(false);
  });

  it('enables guest mode without user', () => {
    useAuthStore.getState().setGuestMode(true);
    const state = useAuthStore.getState();
    expect(state.isGuest).toBe(true);
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });

  it('clears state on logout', () => {
    const testUser: User = {
      id: 'user_456',
      username: 'jane',
      display_name: 'Jane Doe',
      created_at: new Date().toISOString(),
    };
    useAuthStore.getState().setUser(testUser, 'token');
    useAuthStore.getState().logout();
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.accessToken).toBeNull();
  });

  it('updates app settings', () => {
    useAuthStore.getState().updateSettings({
      theme: 'light',
      default_color: '#FFD0E0',
      default_font: 'handwriting',
    });
    const { settings } = useAuthStore.getState();
    expect(settings.theme).toBe('light');
    expect(settings.default_color).toBe('#FFD0E0');
    expect(settings.default_font).toBe('handwriting');
  });
});
