import { Router, Request, Response } from "express";
import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";
import { authenticate } from "../../middleware/authenticate";

const router = Router();

// ─── XP СИСТЕМА ───

// Формула: XP для уровня N = 100 * N^1.5
function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

const XP_REWARDS: Record<string, number> = {
  LOGIN: 10,
  READ_CHAPTER: 15,
  COMMENT: 5,
  RATE_MANGA: 5,
  BOOKMARK: 3,
  FOLLOW: 3,
  DAILY_STREAK_7: 50,
  DAILY_STREAK_30: 200,
  DAILY_STREAK_100: 1000,
  BADGE_EARNED: 25,
  PUBLISH_CHAPTER: 30,
  RECEIVE_DONATION: 20,
  REGISTRATION: 50,
};

export async function grantXp(userId: string, reason: string, customAmount?: number) {
  const amount = customAmount || XP_REWARDS[reason] || 0;
  if (amount === 0) return null;

  // Дедупликация ежедневных наград
  const dailyReasons = ["LOGIN", "READ_CHAPTER"];
  if (dailyReasons.includes(reason)) {
    const key = `xp:daily:${userId}:${reason}`;
    const already = await redis.get(key);
    if (already) return null;
    await redis.setex(key, 86400, "1");
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { xp: { increment: amount } },
  });

  await prisma.xpLog.create({ data: { userId, amount, reason } });

  // Проверить повышение уровня
  const nextLevelXp = xpForLevel(user.level + 1);
  let leveledUp = false;
  let newLevel = user.level;

  if (user.xp >= nextLevelXp) {
    newLevel = user.level + 1;
    await prisma.user.update({ where: { id: userId }, data: { level: newLevel } });
    leveledUp = true;

    await prisma.notification.create({
      data: {
        userId,
        type: "LEVEL_UP",
        title: `🎉 Уровень ${newLevel}!`,
        body: `Поздравляем! Вы достигли уровня ${newLevel}`,
      },
    });

    await prisma.activity.create({
      data: { userId, type: "LEVEL_UP", metadata: { level: newLevel } },
    });
  }

  return { xpGained: amount, totalXp: user.xp, leveledUp, newLevel };
}

// POST /api/v1/gamify/daily-login — ежедневный вход
router.post("/daily-login", authenticate, async (req: Request, res: Response) => {
  const userId = req.user!.sub;

  const streak = await prisma.userStreak.findFirst({
    where: { userId },
    orderBy: { lastLoginAt: "desc" },
  });

  const now = new Date();
  const today = now.toISOString().split("T")[0];

  if (streak) {
    const lastLogin = streak.lastLoginAt.toISOString().split("T")[0];
    if (lastLogin === today) {
      return res.json({ ok: true, data: { alreadyClaimed: true, streak: streak.currentDays } });
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isConsecutive = lastLogin === yesterday.toISOString().split("T")[0];
    const newDays = isConsecutive ? streak.currentDays + 1 : 1;

    await prisma.userStreak.update({
      where: { id: streak.id },
      data: { currentDays: newDays, maxDays: Math.max(newDays, streak.maxDays), lastLoginAt: now },
    });

    let bonusXp = 0;
    if (newDays % 7 === 0) bonusXp = 50;
    if (newDays % 30 === 0) bonusXp = 200;
    if (newDays >= 100 && newDays % 100 === 0) bonusXp = 1000;

    const xpResult = await grantXp(userId, "LOGIN");
    if (bonusXp > 0) await grantXp(userId, `DAILY_STREAK_${newDays}`, bonusXp);

    // Бонусные монеты за стрик
    let bonusCoins = 0;
    if (newDays % 7 === 0) {
      bonusCoins = 10;
      await prisma.user.update({ where: { id: userId }, data: { coins: { increment: bonusCoins } } });
    }

    return res.json({ ok: true, data: { streak: newDays, xp: xpResult, bonusXp, bonusCoins } });
  }

  // Первый вход
  await prisma.userStreak.create({ data: { userId, currentDays: 1, maxDays: 1, lastLoginAt: now } });
  const xpResult = await grantXp(userId, "LOGIN");

  res.json({ ok: true, data: { streak: 1, xp: xpResult, bonusXp: 0, bonusCoins: 0 } });
});

// GET /api/v1/gamify/streak — текущий стрик
router.get("/streak", authenticate, async (req: Request, res: Response) => {
  const streak = await prisma.userStreak.findFirst({
    where: { userId: req.user!.sub },
    orderBy: { lastLoginAt: "desc" },
  });
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
    select: { xp: true, level: true },
  });
  const nextLevelXp = user ? xpForLevel(user.level + 1) : 0;

  res.json({
    ok: true,
    data: {
      currentDays: streak?.currentDays || 0,
      maxDays: streak?.maxDays || 0,
      xp: user?.xp || 0,
      level: user?.level || 1,
      xpToNextLevel: nextLevelXp,
      xpProgress: user ? Math.round((user.xp / nextLevelXp) * 100) : 0,
    },
  });
});

// GET /api/v1/gamify/badges — все бейджи
router.get("/badges", authenticate, async (req: Request, res: Response) => {
  const [allBadges, userBadges] = await Promise.all([
    prisma.badge.findMany({ orderBy: { category: "asc" } }),
    prisma.userBadge.findMany({ where: { userId: req.user!.sub }, select: { badgeId: true, earnedAt: true } }),
  ]);

  const earned = new Set(userBadges.map((b) => b.badgeId));

  const data = allBadges.map((badge) => ({
    ...badge,
    earned: earned.has(badge.id),
    earnedAt: userBadges.find((b) => b.badgeId === badge.id)?.earnedAt || null,
  }));

  res.json({ ok: true, data });
});

// GET /api/v1/gamify/leaderboard — таблица лидеров
router.get("/leaderboard", async (req: Request, res: Response) => {
  const period = req.query.period as string || "all"; // all, month, week
  let dateFilter = {};
  if (period === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    dateFilter = { createdAt: { gte: weekAgo } };
  } else if (period === "month") {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    dateFilter = { createdAt: { gte: monthAgo } };
  }

  const users = await prisma.user.findMany({
    where: { isBanned: false, ...dateFilter },
    orderBy: { xp: "desc" },
    take: 50,
    select: {
      id: true, username: true, displayName: true, avatar: true,
      level: true, xp: true, vipTier: true,
      _count: { select: { badges: true } },
    },
  });

  res.json({ ok: true, data: users });
});

export default router;
export { grantXp, xpForLevel };
