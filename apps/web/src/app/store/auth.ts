import { create } from 'zustand';
import api from '../lib/api';

interface AuthState {
  token: string | null;
  user: any | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.accessToken);
    set({ token: data.accessToken, user: data.user });
  },
  register: async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    localStorage.setItem('token', data.accessToken);
    set({ token: data.accessToken, user: data.user });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null });
  },
}));
