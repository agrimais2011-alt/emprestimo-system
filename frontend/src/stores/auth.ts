import { create } from 'zustand';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

const getStoredAuth = () => {
  try {
    const stored = localStorage.getItem('auth-storage');
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
};

const stored = getStoredAuth();

export const useAuthStore = create<AuthState>((set) => ({
  user: stored?.user || null,
  token: stored?.token || null,
  isAuthenticated: stored?.isAuthenticated || false,
  login: (user, token) => {
    const state = { user, token, isAuthenticated: true };
    localStorage.setItem('auth-storage', JSON.stringify(state));
    set(state);
  },
  logout: () => {
    const state = { user: null, token: null, isAuthenticated: false };
    localStorage.setItem('auth-storage', JSON.stringify(state));
    set(state);
  },
}));
