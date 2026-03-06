// src/services/xp.service.ts
import { prisma } from "../config/db";
import { notificationService } from "./notification.service";

export const XP_REWARDS = {
  CHAPTER_READ: 10,
  DAILY_LOGIN: 25,
  STREAK_BONUS: 50,    // каждые 7 дней стрика
  FIRST_COMMENT: 15,
  CHAT_MESSAGE: 5,
  ACHIEVEMENT: 100,
  REGISTRATION: 50,
  SUBSCRIPTION: 200,
  DONATION_GIVEN: 30,
} as const;

/**
 * Формула уровней: level = floor(sqrt(xp / 100)) + 1
 */
export function calcLevel(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

/**
 * XP, необходимый для достижения следующего уровня
 */
export function xpToNextLevel(level: number): number {
  return Math.pow(level, 2) * 100;
}

/**
 * Добавить XP пользователю, проверить level up и достижения
 */
export async function addXP(userId: string, amount: number, reason: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const newXP = user.xp + amount;
  const oldLevel = calcLevel(user.xp);
  const newLevel = calcLevel(newXP);

  await prisma.user.update({
    where: { id: userId },
    data: { xp: newXP, level: newLevel },
  });

  // Level up notification
  if (newLevel > oldLevel) {
    await notificationService.send(userId, "LEVEL_UP", `Поздравляем! Вы достигли уровня ${newLevel}!`, {
      level: newLevel,
      xp: newXP,
    });
  }

  // Проверка достижений
  await checkAchievements(userId, reason);

  return { xp: newXP, level: newLevel, leveledUp: newLevel > oldLevel };
}

/**
 * Обработка ежедневного входа: стрик + награда
 */
export async function processDailyLogin(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Уже получал сегодня?
  if (user.loginRewardAt && user.loginRewardAt >= today) {
    return { alreadyClaimed: true, streak: user.streak, xp: user.xp };
  }

  // Считаем стрик
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  let newStreak = 1;
  if (user.lastLoginDate && user.lastLoginDate >= yesterday) {
    newStreak = user.streak + 1;
  }

  // Бонус за стрик (каждые 7 дней)
  let totalXP = XP_REWARDS.DAILY_LOGIN;
  if (newStreak % 7 === 0) {
    totalXP += XP_REWARDS.STREAK_BONUS;
  }

  const newXP = user.xp + totalXP;
  const newLevel = calcLevel(newXP);

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: newXP,
      level: newLevel,
      streak: newStreak,
      lastLoginDate: now,
      loginRewardAt: now,
    },
  });

  // Проверяем достижения стрика
  await checkAchievements(userId, "DAILY_LOGIN");

  return {
    alreadyClaimed: false,
    streak: newStreak,
    xp: newXP,
    level: newLevel,
    xpEarned: totalXP,
    streakBonus: newStreak % 7 === 0,
  };
}

/**
 * Проверка и выдача достижений
 */
async function checkAchievements(userId: string, _reason: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      achievements: true,
      readingHistory: true,
      messages: true,
      donationsGiven: true,
    },
  });
  if (!user) return;

  const earnedSlugs = new Set(user.achievements.map((a) => a.achievementId));
  const allAchievements = await prisma.achievement.findMany();

  for (const achievement of allAchievements) {
    if (earnedSlugs.has(achievement.id)) continue;

    const cond = achievement.condition as { type: string; count: number };
    let earned = false;

    switch (cond.type) {
      case "chapters_read":
        earned = user.readingHistory.length >= cond.count;
        break;
      case "streak":
        earned = user.streak >= cond.count;
        break;
      case "messages_sent":
        earned = user.messages.length >= cond.count;
        break;
      case "level":
        earned = user.level >= cond.count;
        break;
      case "donations_given":
        earned = user.donationsGiven.length >= cond.count;
        break;
      case "subscription":
        earned = user.isSubscribed;
        break;
    }

    if (earned) {
      await prisma.userAchievement.create({
        data: { userId, achievementId: achievement.id },
      });

      // Добавляем XP за достижение (без рекурсии в checkAchievements)
      const newXP = user.xp + achievement.xpReward;
      await prisma.user.update({
        where: { id: userId },
        data: { xp: newXP, level: calcLevel(newXP) },
      });

      await notificationService.send(
        userId,
        "ACHIEVEMENT",
        `Достижение разблокировано: ${achievement.name}! +${achievement.xpReward} XP`,
        { achievementId: achievement.id, icon: achievement.icon }
      );
    }
  }
}

export const xpService = { addXP, processDailyLogin, calcLevel, xpToNextLevel };
