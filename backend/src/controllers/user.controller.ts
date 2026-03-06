// src/controllers/user.controller.ts
import { Request, Response } from "express";
import { prisma } from "../config/db";
import { AuthRequest } from "../utils/types";
import { sendSuccess, sendError, sanitizeUser } from "../utils/helpers";
import { xpService } from "../services/xp.service";
import { notificationService } from "../services/notification.service";

export const getProfile = async (req: Request, res: Response) => {
  try {
    const { username } = req.params;

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        achievements: { include: { achievement: true } },
        manga: {
          include: {
            genres: { include: { genre: true } },
            _count: { select: { chapters: true } },
          },
        },
        _count: {
          select: {
            readingHistory: true,
            messages: true,
            donationsGiven: true,
            donationsReceived: true,
          },
        },
      },
    });

    if (!user) return sendError(res, "User not found", 404);
    return sendSuccess(res, sanitizeUser(user));
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { displayName, bio, penName } = req.body;

    const updateData: any = {};
    if (displayName) updateData.displayName = displayName;
    if (bio !== undefined) updateData.bio = bio;
    if (penName !== undefined) updateData.penName = penName;

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return sendSuccess(res, sanitizeUser(user));
  } catch (err) {
    return sendError(res, "Failed to update profile", 500);
  }
};

export const getLeaderboard = async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { xp: "desc" },
      take: 50,
      select: {
        id: true,
        username: true,
        displayName: true,
        avatar: true,
        xp: true,
        level: true,
        isVIP: true,
        streak: true,
      },
    });

    return sendSuccess(res, users);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const claimDailyReward = async (req: AuthRequest, res: Response) => {
  try {
    const result = await xpService.processDailyLogin(req.user!.userId);
    if (!result) return sendError(res, "User not found", 404);
    return sendSuccess(res, result);
  } catch (err) {
    return sendError(res, "Failed to claim reward", 500);
  }
};

export const getAchievements = async (_req: Request, res: Response) => {
  try {
    const achievements = await prisma.achievement.findMany({
      orderBy: { xpReward: "asc" },
    });
    return sendSuccess(res, achievements);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const getUserAchievements = async (req: AuthRequest, res: Response) => {
  try {
    const achievements = await prisma.userAchievement.findMany({
      where: { userId: req.user!.userId },
      include: { achievement: true },
      orderBy: { earnedAt: "desc" },
    });
    return sendSuccess(res, achievements);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const { notifications, total } = await notificationService.getForUser(
      req.user!.userId,
      page
    );
    return sendSuccess(res, { notifications, total, page });
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const markNotificationRead = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await notificationService.markRead(req.user!.userId, id);
    return sendSuccess(res, { marked: true });
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const markAllNotificationsRead = async (req: AuthRequest, res: Response) => {
  try {
    await notificationService.markAllRead(req.user!.userId);
    return sendSuccess(res, { marked: true });
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const subscribeManga = async (req: AuthRequest, res: Response) => {
  try {
    const { mangaId } = req.params;
    const userId = req.user!.userId;

    const manga = await prisma.manga.findUnique({ where: { id: mangaId } });
    if (!manga) return sendError(res, "Manga not found", 404);

    await prisma.userSubscription.upsert({
      where: { userId_mangaId: { userId, mangaId } },
      update: {},
      create: { userId, mangaId },
    });

    return sendSuccess(res, { subscribed: true });
  } catch (err) {
    return sendError(res, "Failed to subscribe", 500);
  }
};

export const unsubscribeManga = async (req: AuthRequest, res: Response) => {
  try {
    const { mangaId } = req.params;
    await prisma.userSubscription.deleteMany({
      where: { userId: req.user!.userId, mangaId },
    });
    return sendSuccess(res, { subscribed: false });
  } catch (err) {
    return sendError(res, "Failed to unsubscribe", 500);
  }
};
