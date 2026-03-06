// src/middleware/auth.middleware.ts
import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { redis } from "../config/redis";
import { AuthRequest, JwtPayload } from "../utils/types";

/**
 * JWT middleware: проверяет access token из Authorization header.
 * Token blacklist хранится в Redis (при logout).
 */
export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, error: "Token not provided" });
    }

    const token = authHeader.split(" ")[1];

    // Проверяем blacklist (отозванные токены)
    const isBlacklisted = await redis.get(`bl:${token}`);
    if (isBlacklisted) {
      return res.status(401).json({ success: false, error: "Token revoked" });
    }

    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = { userId: payload.userId, role: payload.role };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ success: false, error: "Token expired" });
    }
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
};

/**
 * Optional auth: не блокирует запрос, но добавляет user если токен валиден.
 */
export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const isBlacklisted = await redis.get(`bl:${token}`);
      if (!isBlacklisted) {
        const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
        req.user = { userId: payload.userId, role: payload.role };
      }
    }
  } catch {
    // Игнорируем — auth опциональный
  }
  next();
};
