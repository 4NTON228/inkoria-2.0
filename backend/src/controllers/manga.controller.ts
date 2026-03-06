// src/controllers/manga.controller.ts
import { Request, Response } from "express";
import sharp from "sharp";
import slugify from "slugify";
import { prisma } from "../config/db";
import { redis } from "../config/redis";
import { uploadToS3 } from "../config/s3";
import { AuthRequest } from "../utils/types";
import { sendSuccess, sendError, sendPaginated, parsePagination } from "../utils/helpers";

export const listManga = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = parsePagination(req.query as any);
    const { genre, status, search, sort = "createdAt" } = req.query;

    const where: any = {};
    if (genre) {
      where.genres = { some: { genre: { slug: genre } } };
    }
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: "insensitive" } },
        { description: { contains: search as string, mode: "insensitive" } },
      ];
    }

    const orderBy: any = {};
    if (sort === "rating") orderBy.rating = "desc";
    else if (sort === "views") orderBy.views = "desc";
    else orderBy.createdAt = "desc";

    const [manga, total] = await Promise.all([
      prisma.manga.findMany({
        where,
        include: {
          author: { select: { id: true, displayName: true, penName: true, avatar: true } },
          genres: { include: { genre: true } },
          _count: { select: { chapters: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.manga.count({ where }),
    ]);

    return sendPaginated(res, manga, total, page, limit);
  } catch (err) {
    console.error("List manga error:", err);
    return sendError(res, "Internal server error", 500);
  }
};

export const getManga = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const manga = await prisma.manga.findUnique({
      where: { slug },
      include: {
        author: { select: { id: true, displayName: true, penName: true, avatar: true, bio: true } },
        genres: { include: { genre: true } },
        chapters: {
          orderBy: { number: "asc" },
          select: {
            id: true, number: true, title: true, isPremium: true,
            earlyAccess: true, views: true, releaseDate: true, createdAt: true,
          },
        },
        _count: { select: { chapters: true, readingHistory: true, subscriptions: true } },
      },
    });

    if (!manga) return sendError(res, "Manga not found", 404);

    // Инкремент просмотров (debounce через Redis)
    await redis.incr(`manga:views:${manga.id}`);

    return sendSuccess(res, manga);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const createManga = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, genres, isAdult } = req.body;
    const file = req.file;

    if (!file) return sendError(res, "Cover image is required", 400);

    // Конвертируем обложку в WebP
    const webpBuffer = await sharp(file.buffer)
      .resize(600, 850, { fit: "cover" })
      .webp({ quality: 85 })
      .toBuffer();

    const slug = slugify(title, { lower: true, strict: true }) + "-" + Date.now().toString(36);
    const coverKey = `manga/${slug}/cover.webp`;
    const coverUrl = await uploadToS3(coverKey, webpBuffer, "image/webp");

    const manga = await prisma.manga.create({
      data: {
        slug,
        title,
        description,
        cover: coverUrl,
        authorId: req.user!.userId,
        isAdult: isAdult || false,
        genres: {
          create: genres.map((genreId: string) => ({ genreId })),
        },
      },
      include: {
        genres: { include: { genre: true } },
        author: { select: { displayName: true, penName: true } },
      },
    });

    // Автоматически создаём чат-комнату для манги
    await prisma.chatRoom.create({
      data: {
        name: `#${slug}`,
        type: "MANGA_SERIES",
        mangaId: manga.id,
      },
    });

    return sendSuccess(res, manga, 201);
  } catch (err) {
    console.error("Create manga error:", err);
    return sendError(res, "Failed to create manga", 500);
  }
};

export const updateManga = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, genres, isAdult } = req.body;

    const manga = await prisma.manga.findUnique({ where: { id } });
    if (!manga) return sendError(res, "Manga not found", 404);
    if (manga.authorId !== req.user!.userId && req.user!.role !== "ADMIN") {
      return sendError(res, "Not authorized", 403);
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (isAdult !== undefined) updateData.isAdult = isAdult;

    // Обновляем обложку если загружена
    if (req.file) {
      const webpBuffer = await sharp(req.file.buffer)
        .resize(600, 850, { fit: "cover" })
        .webp({ quality: 85 })
        .toBuffer();
      const coverKey = `manga/${manga.slug}/cover.webp`;
      updateData.cover = await uploadToS3(coverKey, webpBuffer, "image/webp");
    }

    // Обновляем жанры
    if (genres?.length) {
      await prisma.mangaGenre.deleteMany({ where: { mangaId: id } });
      await prisma.mangaGenre.createMany({
        data: genres.map((genreId: string) => ({ mangaId: id, genreId })),
      });
    }

    const updated = await prisma.manga.update({
      where: { id },
      data: updateData,
      include: {
        genres: { include: { genre: true } },
        author: { select: { displayName: true, penName: true } },
      },
    });

    // Инвалидируем кэш
    await redis.del(`manga:${manga.slug}`);

    return sendSuccess(res, updated);
  } catch (err) {
    return sendError(res, "Failed to update manga", 500);
  }
};

export const deleteManga = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const manga = await prisma.manga.findUnique({ where: { id } });
    if (!manga) return sendError(res, "Manga not found", 404);
    if (manga.authorId !== req.user!.userId && req.user!.role !== "ADMIN") {
      return sendError(res, "Not authorized", 403);
    }

    await prisma.manga.delete({ where: { id } });
    await redis.del(`manga:${manga.slug}`);

    return sendSuccess(res, { message: "Manga deleted" });
  } catch (err) {
    return sendError(res, "Failed to delete manga", 500);
  }
};

export const getTrending = async (_req: Request, res: Response) => {
  try {
    const { recommendationService } = await import("../services/recommendation.service");
    const trending = await recommendationService.getTrending();
    return sendSuccess(res, trending);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const getRecommendations = async (req: AuthRequest, res: Response) => {
  try {
    const { recommendationService } = await import("../services/recommendation.service");
    const recs = await recommendationService.getForUser(req.user!.userId);
    return sendSuccess(res, recs);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const rateManga = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    const manga = await prisma.manga.findUnique({ where: { id } });
    if (!manga) return sendError(res, "Manga not found", 404);

    // Пересчёт рейтинга (простой средний)
    const newCount = manga.ratingCount + 1;
    const newRating = (manga.rating * manga.ratingCount + rating) / newCount;

    const updated = await prisma.manga.update({
      where: { id },
      data: {
        rating: Math.round(newRating * 100) / 100,
        ratingCount: newCount,
      },
    });

    return sendSuccess(res, { rating: updated.rating, ratingCount: updated.ratingCount });
  } catch (err) {
    return sendError(res, "Failed to rate manga", 500);
  }
};
