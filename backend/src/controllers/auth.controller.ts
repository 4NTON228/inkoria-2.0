// src/controllers/auth.controller.ts
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db";
import { redis } from "../config/redis";
import { env } from "../config/env";
import { AuthRequest, JwtPayload } from "../utils/types";
import { sendSuccess, sendError, sanitizeUser } from "../utils/helpers";
import { addXP, XP_REWARDS } from "../services/xp.service";

function generateTokens(userId: string, role: string) {
  const accessToken = jwt.sign({ userId, role }, env.JWT_SECRET, { expiresIn: "15m" });
  const refreshToken = jwt.sign({ userId, role }, env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
  return { accessToken, refreshToken };
}

export const register = async (req: Request, res: Response) => {
  try {
    const { email, username, password, displayName } = req.body;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return sendError(res, "Пользователь с таким email или username уже существует", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
        displayName: displayName || username,
      },
    });

    const { accessToken, refreshToken } = generateTokens(user.id, user.role);

    // Начальные XP
    await addXP(user.id, XP_REWARDS.REGISTRATION, "REGISTRATION");

    // Set refresh token as httpOnly cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 дней
      path: "/api/auth",
    });

    return sendSuccess(res, { user: sanitizeUser(user), accessToken }, 201);
  } catch (err) {
    console.error("Register error:", err);
    return sendError(res, "Internal server error", 500);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return sendError(res, "Неверный email или пароль", 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return sendError(res, "Неверный email или пароль", 401);
    }

    const { accessToken, refreshToken } = generateTokens(user.id, user.role);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    return sendSuccess(res, { user: sanitizeUser(user), accessToken });
  } catch (err) {
    console.error("Login error:", err);
    return sendError(res, "Internal server error", 500);
  }
};

export const refresh = async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return sendError(res, "Refresh token not provided", 401);
    }

    // Проверяем blacklist
    const isBlacklisted = await redis.get(`bl:${token}`);
    if (isBlacklisted) {
      return sendError(res, "Token revoked", 401);
    }

    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;

    // Получаем актуальную роль из БД
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) {
      return sendError(res, "User not found", 404);
    }

    // Ротация: blacklist старый refresh token
    const oldTokenTTL = 30 * 24 * 60 * 60; // 30 дней
    await redis.set(`bl:${token}`, "1", "EX", oldTokenTTL);

    // Новые токены
    const { accessToken, refreshToken } = generateTokens(user.id, user.role);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    return sendSuccess(res, { accessToken, user: sanitizeUser(user) });
  } catch (err) {
    return sendError(res, "Invalid refresh token", 401);
  }
};

export const logout = async (req: AuthRequest, res: Response) => {
  try {
    // Blacklist access token
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const accessToken = authHeader.split(" ")[1];
      await redis.set(`bl:${accessToken}`, "1", "EX", 900); // 15 min TTL
    }

    // Blacklist refresh token
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      await redis.set(`bl:${refreshToken}`, "1", "EX", 30 * 24 * 60 * 60);
    }

    res.clearCookie("refreshToken", { path: "/api/auth" });
    return sendSuccess(res, { message: "Logged out" });
  } catch (err) {
    return sendError(res, "Logout failed", 500);
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        achievements: { include: { achievement: true } },
        _count: {
          select: {
            readingHistory: true,
            messages: true,
            donationsGiven: true,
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
