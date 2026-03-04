import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";

export async function registerUser(email: string, username: string, password: string, displayName: string) {
  const exists = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (exists) {
    throw Object.assign(new Error("ПОЛЬЗОВАТЕЛЬ_СУЩЕСТВУЕТ"), { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { email, username, displayName, passwordHash },
  });

  // Стартовый XP
  await prisma.xpLog.create({ data: { userId: user.id, amount: 50, reason: "REGISTRATION" } });
  await prisma.user.update({ where: { id: user.id }, data: { xp: 50 } });

  const tokens = generateTokens(user);
  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw Object.assign(new Error("НЕВЕРНЫЕ_ДАННЫЕ"), { status: 401 });
  if (user.isBanned) throw Object.assign(new Error("ЗАБЛОКИРОВАН"), { status: 403 });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw Object.assign(new Error("НЕВЕРНЫЕ_ДАННЫЕ"), { status: 401 });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const tokens = generateTokens(user);
  return {
    ...tokens,
    user: sanitizeUser(user),
  };
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as {
    sub: string;
    role: string;
    username: string;
  };
}

export function generateAccessToken(payload: { sub: string; role: string; username: string }) {
  return jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: process.env.JWT_EXPIRES_IN || "15m" });
}

function generateTokens(user: { id: string; role: string; username: string }) {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role, username: user.username },
    process.env.JWT_SECRET!,
    { expiresIn: process.env.JWT_EXPIRES_IN || "15m" }
  );
  const refreshToken = jwt.sign(
    { sub: user.id, role: user.role, username: user.username },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
  return { accessToken, refreshToken };
}

function sanitizeUser(user: any) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    role: user.role,
    level: user.level,
    xp: user.xp,
    coins: user.coins,
    vipTier: user.vipTier,
  };
}
