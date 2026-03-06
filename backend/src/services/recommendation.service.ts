// src/services/recommendation.service.ts
import { prisma } from "../config/db";
import { redis } from "../config/redis";

class RecommendationService {
  /**
   * Персональные рекомендации на основе истории чтения
   */
  async getForUser(userId: string, limit = 10) {
    // Кэш на 2 часа
    const cacheKey = `recommendations:${userId}`;
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    // 1. История чтения
    const history = await prisma.readingHistory.findMany({
      where: { userId },
      include: {
        manga: {
          include: { genres: { include: { genre: true } } },
        },
      },
      orderBy: { readAt: "desc" },
      take: 20,
    });

    // 2. Любимые жанры
    const genreCount: Record<string, number> = {};
    history.forEach((h) => {
      h.manga.genres.forEach((g) => {
        genreCount[g.genre.slug] = (genreCount[g.genre.slug] || 0) + 1;
      });
    });

    const topGenres = Object.entries(genreCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([g]) => g);

    if (topGenres.length === 0) {
      // Нет истории — возвращаем trending
      return this.getTrending(limit);
    }

    // 3. Манга похожих жанров, которую не читал
    const readMangaIds = [...new Set(history.map((h) => h.mangaId))];

    const recommendations = await prisma.manga.findMany({
      where: {
        id: { notIn: readMangaIds },
        genres: { some: { genre: { slug: { in: topGenres } } } },
      },
      include: {
        author: { select: { displayName: true, penName: true, avatar: true } },
        genres: { include: { genre: true } },
        _count: { select: { chapters: true } },
      },
      orderBy: { rating: "desc" },
      take: limit,
    });

    await redis.set(cacheKey, JSON.stringify(recommendations), "EX", 7200);
    return recommendations;
  }

  /**
   * Trending манга (кэш 1 час)
   */
  async getTrending(limit = 20) {
    const cacheKey = "trending:manga";
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const manga = await prisma.manga.findMany({
      include: {
        author: { select: { displayName: true, penName: true, avatar: true } },
        genres: { include: { genre: true } },
        _count: { select: { chapters: true } },
      },
      orderBy: [{ views: "desc" }, { rating: "desc" }],
      take: limit,
    });

    await redis.set(cacheKey, JSON.stringify(manga), "EX", 3600);
    return manga;
  }

  /**
   * Пересчёт trending (вызывается из BullMQ cron)
   */
  async recalcTrending() {
    const manga = await prisma.manga.findMany({
      include: {
        author: { select: { displayName: true, penName: true, avatar: true } },
        genres: { include: { genre: true } },
        _count: { select: { chapters: true } },
      },
      orderBy: [{ views: "desc" }, { rating: "desc" }],
      take: 20,
    });

    await redis.set("trending:manga", JSON.stringify(manga), "EX", 3600);
    return manga;
  }
}

export const recommendationService = new RecommendationService();
