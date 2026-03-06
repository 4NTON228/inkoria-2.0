// src/jobs/index.ts
import { Queue, Worker } from "bullmq";
import { redis } from "../config/redis";
import { recommendationService } from "../services/recommendation.service";
import { prisma } from "../config/db";

const connection = { connection: redis };

// ── Queues ──
export const trendingQueue = new Queue("trending", connection);
export const notificationQueue = new Queue("notifications", connection);
export const viewSyncQueue = new Queue("view-sync", connection);

// ── Workers ──

// Пересчёт trending каждый час
new Worker(
  "trending",
  async () => {
    console.log("📊 Recalculating trending...");
    await recommendationService.recalcTrending();
    console.log("✅ Trending recalculated");
  },
  connection
);

// Синхронизация просмотров из Redis в PostgreSQL
new Worker(
  "view-sync",
  async () => {
    console.log("👁️ Syncing views from Redis...");
    const keys = await redis.keys("manga:views:*");

    for (const key of keys) {
      const mangaId = key.replace("manga:views:", "");
      const views = await redis.getdel(key);
      if (views && parseInt(views) > 0) {
        await prisma.manga.update({
          where: { id: mangaId },
          data: { views: { increment: parseInt(views) } },
        }).catch(() => {});
      }
    }

    console.log(`✅ Synced views for ${keys.length} manga`);
  },
  connection
);

// ── Cron Schedules ──
export async function setupCronJobs() {
  // Trending пересчёт каждый час
  await trendingQueue.add("recalc", {}, {
    repeat: { every: 60 * 60 * 1000 }, // 1 hour
  });

  // Синхронизация просмотров каждые 5 минут
  await viewSyncQueue.add("sync", {}, {
    repeat: { every: 5 * 60 * 1000 }, // 5 minutes
  });

  console.log("✅ Cron jobs scheduled");
}
