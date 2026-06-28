import { create } from 'zustand';
import type { User } from '../types/user';

interface AuthState {
  user: User | null;
  token: string | null;
  riderId: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, riderId: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
  restoreFromStorage: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  riderId: null,
  isAuthenticated: false,

  setAuth: (user, token, riderId) => {
    localStorage.setItem('gl_token', token);
    localStorage.setItem('gl_user', JSON.stringify(user));
    localStorage.setItem('gl_rider_id', riderId);
    set({ user, token, riderId, isAuthenticated: true });
  },

  updateUser: (updates) =>
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, ...updates };
      localStorage.setItem('gl_user', JSON.stringify(updated));
      return { user: updated };
    }),

  logout: () => {
    localStorage.removeItem('gl_token');
    localStorage.removeItem('gl_user');
    localStorage.removeItem('gl_rider_id');
    set({ user: null, token: null, riderId: null, isAuthenticated: false });
  },

  restoreFromStorage: () => {
    const token = localStorage.getItem('gl_token');
    const userRaw = localStorage.getItem('gl_user');
    const riderId = localStorage.getItem('gl_rider_id');
    if (token && userRaw && riderId) {
      try {
        const user = JSON.parse(userRaw) as User;
        set({ user, token, riderId, isAuthenticated: true });
      } catch {
        localStorage.removeItem('gl_user');
      }
    }
  },
}));
