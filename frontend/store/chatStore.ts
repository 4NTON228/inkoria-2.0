// store/chatStore.ts
import { create } from "zustand";

export interface ChatMessage {
  id: string;
  roomId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    isVIP: boolean;
    level: number;
    role: string;
  };
  replyTo?: {
    id: string;
    content: string;
    user: { username: string };
  } | null;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: string;
  onlineCount: number;
  _count: { messages: number; members: number };
}

interface ChatState {
  rooms: ChatRoom[];
  activeRoomId: string | null;
  messages: Record<string, ChatMessage[]>;
  onlineUsers: Record<string, string[]>;
  typingUsers: Record<string, string[]>;

  setRooms: (rooms: ChatRoom[]) => void;
  setActiveRoom: (roomId: string | null) => void;
  setMessages: (roomId: string, messages: ChatMessage[]) => void;
  addMessage: (roomId: string, message: ChatMessage) => void;
  setOnlineUsers: (roomId: string, users: string[]) => void;
  addOnlineUser: (roomId: string, userId: string) => void;
  removeOnlineUser: (roomId: string, userId: string) => void;
  setTyping: (roomId: string, userId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  rooms: [],
  activeRoomId: null,
  messages: {},
  onlineUsers: {},
  typingUsers: {},

  setRooms: (rooms) => set({ rooms }),
  setActiveRoom: (roomId) => set({ activeRoomId: roomId }),

  setMessages: (roomId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [roomId]: messages },
    })),

  addMessage: (roomId, message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [roomId]: [...(state.messages[roomId] || []), message],
      },
    })),

  setOnlineUsers: (roomId, users) =>
    set((state) => ({
      onlineUsers: { ...state.onlineUsers, [roomId]: users },
    })),

  addOnlineUser: (roomId, userId) =>
    set((state) => {
      const current = state.onlineUsers[roomId] || [];
      if (current.includes(userId)) return state;
      return {
        onlineUsers: { ...state.onlineUsers, [roomId]: [...current, userId] },
      };
    }),

  removeOnlineUser: (roomId, userId) =>
    set((state) => ({
      onlineUsers: {
        ...state.onlineUsers,
        [roomId]: (state.onlineUsers[roomId] || []).filter((id) => id !== userId),
      },
    })),

  setTyping: (roomId, userId, isTyping) =>
    set((state) => {
      const current = state.typingUsers[roomId] || [];
      const updated = isTyping
        ? [...new Set([...current, userId])]
        : current.filter((id) => id !== userId);
      return { typingUsers: { ...state.typingUsers, [roomId]: updated } };
    }),
}));
