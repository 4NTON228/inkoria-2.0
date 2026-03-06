import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Интерцептор для добавления токена
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Типы
export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  username: string;
}

// Auth API
export const authApi = {
  login: (data: LoginData) => api.post('/auth/login', data),
  register: (data: RegisterData) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// Manga API
export const mangaApi = {
  getAll: (params?: any) => api.get('/manga', { params }),
  getOne: (id: string) => api.get(`/manga/${id}`),
  getChapters: (mangaId: string) => api.get(`/manga/${mangaId}/chapters`),
  getChapter: (mangaId: string, chapterId: string) =>
    api.get(`/manga/${mangaId}/chapters/${chapterId}`),
};

// Gamification API
export const gamifyApi = {
  getStreak: () => api.get('/gamify/streak'),
  getBadges: () => api.get('/gamify/badges'),
  getLeaderboard: (period?: string) =>
    api.get('/gamify/leaderboard', { params: { period } }),
  dailyLogin: () => api.post('/gamify/daily-login'),
};

// Chat API
export const chatApi = {
  getRooms: () => api.get('/chat/rooms'),
  getMessages: (roomId: string) => api.get(`/chat/rooms/${roomId}/messages`),
  createRoom: (data: any) => api.post('/chat/rooms', data),
};
