// src/controllers/chapter.controller.ts
import { Request, Response } from "express";
import sharp from "sharp";
import { prisma } from "../config/db";
import { uploadToS3 } from "../config/s3";
import { AuthRequest } from "../utils/types";
import { sendSuccess, sendError } from "../utils/helpers";
import { addXP, XP_REWARDS } from "../services/xp.service";
import { notificationService } from "../services/notification.service";

export const getChapter = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const chapter = await prisma.chapter.findUnique({
      where: { id },
      include: {
        manga: {
          select: { id: true, slug: true, title: true, authorId: true },
        },
      },
    });

    if (!chapter) return sendError(res, "Chapter not found", 404);

    // Проверка Premium/Early Access
    if (chapter.isPremium || (chapter.earlyAccess && chapter.earlyAccess > new Date())) {
      if (!req.user) {
        return sendError(res, "Premium content requires authentication", 401);
      }
      const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
      if (!user?.isVIP && !user?.isSubscribed) {
        return sendError(res, "Premium content requires VIP or subscription", 403);
      }
    }

    // Инкремент просмотров
    await prisma.chapter.update({
      where: { id },
      data: { views: { increment: 1 } },
    });

    return sendSuccess(res, chapter);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const uploadChapter = async (req: AuthRequest, res: Response) => {
  try {
    const { mangaId, number, title, isPremium, earlyAccessDate } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return sendError(res, "At least one page is required", 400);
    }

    // Проверяем авторство
    const manga = await prisma.manga.findUnique({ where: { id: mangaId } });
    if (!manga) return sendError(res, "Manga not found", 404);
    if (manga.authorId !== req.user!.userId) {
      return sendError(res, "Not authorized", 403);
    }

    // Загрузка страниц параллельно с конвертацией в WebP
    const uploadPromises = files.map(async (file, index) => {
      const key = `manga/${manga.slug}/chapter-${number}/page-${String(index + 1).padStart(3, "0")}.webp`;

      const webpBuffer = await sharp(file.buffer)
        .webp({ quality: 85 })
        .toBuffer();

      return uploadToS3(key, webpBuffer, "image/webp");
    });

    const pageUrls = await Promise.all(uploadPromises);

    const chapter = await prisma.chapter.create({
      data: {
        mangaId,
        number: parseFloat(number),
        title,
        pages: pageUrls,
        isPremium: isPremium === "true" || isPremium === true,
        earlyAccess: earlyAccessDate ? new Date(earlyAccessDate) : null,
      },
    });

    // Уведомить подписчиков
    const subscribers = await prisma.userSubscription.findMany({
      where: { mangaId },
      select: { userId: true },
    });

    for (const sub of subscribers) {
      await notificationService.send(
        sub.userId,
        "NEW_CHAPTER",
        `Новая глава ${manga.title}: Глава ${number}${title ? ` — ${title}` : ""}`,
        { mangaId, chapterId: chapter.id, mangaSlug: manga.slug }
      );
    }

    return sendSuccess(res, chapter, 201);
  } catch (err) {
    console.error("Upload chapter error:", err);
    return sendError(res, "Failed to upload chapter", 500);
  }
};

export const markChapterRead = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.userId;

    const chapter = await prisma.chapter.findUnique({
      where: { id },
      include: { manga: true },
    });
    if (!chapter) return sendError(res, "Chapter not found", 404);

    // Upsert reading history
    await prisma.readingHistory.upsert({
      where: { userId_chapterId: { userId, chapterId: id } },
      update: { readAt: new Date() },
      create: {
        userId,
        mangaId: chapter.mangaId,
        chapterId: id,
      },
    });

    // XP за чтение
    const xpResult = await addXP(userId, XP_REWARDS.CHAPTER_READ, "CHAPTER_READ");

    return sendSuccess(res, {
      read: true,
      ...xpResult,
    });
  } catch (err) {
    return sendError(res, "Failed to mark chapter read", 500);
  }
};

export const updateChapter = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, isPremium, earlyAccessDate } = req.body;

    const chapter = await prisma.chapter.findUnique({
      where: { id },
      include: { manga: true },
    });
    if (!chapter) return sendError(res, "Chapter not found", 404);
    if (chapter.manga.authorId !== req.user!.userId && req.user!.role !== "ADMIN") {
      return sendError(res, "Not authorized", 403);
    }

    const updated = await prisma.chapter.update({
      where: { id },
      data: {
        title: title ?? chapter.title,
        isPremium: isPremium ?? chapter.isPremium,
        earlyAccess: earlyAccessDate ? new Date(earlyAccessDate) : chapter.earlyAccess,
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return sendError(res, "Failed to update chapter", 500);
  }
};

export const deleteChapter = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const chapter = await prisma.chapter.findUnique({
      where: { id },
      include: { manga: true },
    });
    if (!chapter) return sendError(res, "Chapter not found", 404);
    if (chapter.manga.authorId !== req.user!.userId && req.user!.role !== "ADMIN") {
      return sendError(res, "Not authorized", 403);
    }

    await prisma.chapter.delete({ where: { id } });
    return sendSuccess(res, { message: "Chapter deleted" });
  } catch (err) {
    return sendError(res, "Failed to delete chapter", 500);
  }
};
