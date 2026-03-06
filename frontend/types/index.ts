// types/index.ts

export interface Manga {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover: string;
  status: "ONGOING" | "COMPLETED" | "HIATUS" | "DROPPED";
  isAdult: boolean;
  views: number;
  rating: number;
  ratingCount: number;
  authorId: string;
  author: {
    id: string;
    displayName: string | null;
    penName: string | null;
    avatar: string | null;
  };
  genres: Array<{ genre: { id: string; name: string; slug: string } }>;
  _count: { chapters: number };
  chapters?: Chapter[];
  createdAt: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string | null;
  pages: string[];
  isPremium: boolean;
  earlyAccess: string | null;
  views: number;
  releaseDate: string;
  createdAt: string;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Achievement {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
}

export interface UserAchievement {
  achievementId: string;
  achievement: Achievement;
  earnedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
