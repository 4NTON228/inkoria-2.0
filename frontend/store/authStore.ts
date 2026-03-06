// store/authStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, setAccessToken } from "../lib/api";
import { connectSocket, disconnectSocket } from "../lib/socket";

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  bio: string | null;
  role: "USER" | "AUTHOR" | "MODERATOR" | "ADMIN";
  isVIP: boolean;
  isSubscribed: boolean;
  penName: string | null;
  xp: number;
  level: number;
  streak: number;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; username: string; password: string; displayName?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setUser: (user: User) => void;
  updateXP: (xp: number, level: number) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,

      login: async (email, password) => {
        const { data } = await api.post("/auth/login", { email, password });
        const { user, accessToken } = data.data;
        setAccessToken(accessToken);
        set({ user, isAuthenticated: true, isLoading: false });
        connectSocket();
      },

      register: async (formData) => {
        const { data } = await api.post("/auth/register", formData);
        const { user, accessToken } = data.data;
        setAccessToken(accessToken);
        set({ user, isAuthenticated: true, isLoading: false });
        connectSocket();
      },

      logout: async () => {
        try {
          await api.post("/auth/logout");
        } catch {}
        setAccessToken(null);
        disconnectSocket();
        set({ user: null, isAuthenticated: false, isLoading: false });
      },

      refreshAuth: async () => {
        try {
          const { data } = await api.post("/auth/refresh");
          const { user, accessToken } = data.data;
          setAccessToken(accessToken);
          set({ user, isAuthenticated: true, isLoading: false });
          connectSocket();
        } catch {
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      },

      setUser: (user) => set({ user }),

      updateXP: (xp, level) =>
        set((state) => ({
          user: state.user ? { ...state.user, xp, level } : null,
        })),
    }),
    {
      name: "inkoria-auth",
      // Только флаг isAuthenticated — токен в памяти
      partialize: (state) => ({ isAuthenticated: state.isAuthenticated }),
    }
  )
);
