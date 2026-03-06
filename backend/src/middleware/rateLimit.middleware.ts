// src/middleware/rateLimit.middleware.ts
import { Request, Response, NextFunction } from "express";
import { redis } from "../config/redis";

interface RateLimitOptions {
  windowMs: number;  // окно в миллисекундах
  max: number;       // макс. запросов за окно
  keyPrefix?: string;
}

export const rateLimit = (opts: RateLimitOptions) => {
  const { windowMs, max, keyPrefix = "rl" } = opts;
  const windowSec = Math.ceil(windowMs / 1000);

  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${keyPrefix}:${ip}`;

    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSec);
      }

      res.setHeader("X-RateLimit-Limit", max);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, max - count));

      if (count > max) {
        return res.status(429).json({
          success: false,
          error: "Too many requests. Try again later.",
        });
      }

      next();
    } catch {
      // Если Redis недоступен — пропускаем
      next();
    }
  };
};

// Пресеты
export const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, keyPrefix: "rl:api" });
export const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, keyPrefix: "rl:auth" });
export const uploadLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 30, keyPrefix: "rl:upload" });
