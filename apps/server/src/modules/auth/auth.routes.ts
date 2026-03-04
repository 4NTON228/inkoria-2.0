import { Router, Request, Response } from "express";
import { z } from "zod";
import { registerUser, loginUser, verifyRefreshToken, generateAccessToken } from "./auth.service";
import { validate } from "../../middleware/validate";
import { authenticate } from "../../middleware/authenticate";
import { prisma } from "../../lib/prisma";

const router = Router();

const registerSchema = z.object({
  email: z.string().email("Некорректный email"),
  username: z.string().min(3, "Минимум 3 символа").max(30).regex(/^[a-zA-Z0-9_]+$/, "Только латиница, цифры, _"),
  password: z.string().min(8, "Минимум 8 символов"),
  displayName: z.string().min(1, "Обязательное поле").max(50),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// POST /api/v1/auth/register
router.post("/register", validate(registerSchema), async (req: Request, res: Response) => {
  try {
    const result = await registerUser(req.body.email, req.body.username, req.body.password, req.body.displayName);

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ ok: true, data: { accessToken: result.accessToken, user: result.user } });
  } catch (err: any) {
    const status = err.status || 500;
    res.status(status).json({ ok: false, error: { code: err.message } });
  }
});

// POST /api/v1/auth/login
router.post("/login", validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const result = await loginUser(req.body.email, req.body.password);

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ ok: true, data: { accessToken: result.accessToken, user: result.user } });
  } catch (err: any) {
    const status = err.status || 500;
    res.status(status).json({ ok: false, error: { code: err.message } });
  }
});

// POST /api/v1/auth/refresh
router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ ok: false, error: { code: "НЕТ_REFRESH_ТОКЕНА" } });

    const payload = verifyRefreshToken(token);
    const accessToken = generateAccessToken({ sub: payload.sub, role: payload.role, username: payload.username });

    res.json({ ok: true, data: { accessToken } });
  } catch {
    res.status(401).json({ ok: false, error: { code: "НЕВАЛИДНЫЙ_REFRESH_ТОКЕН" } });
  }
});

// POST /api/v1/auth/logout
router.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie("refreshToken");
  res.json({ ok: true });
});

// GET /api/v1/auth/me
router.get("/me", authenticate, async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
    select: {
      id: true, email: true, username: true, displayName: true,
      avatar: true, bio: true, role: true, level: true, xp: true,
      coins: true, vipTier: true, createdAt: true,
      _count: { select: { followers: true, following: true, mangas: true } },
    },
  });
  if (!user) return res.status(404).json({ ok: false, error: { code: "НЕ_НАЙДЕН" } });
  res.json({ ok: true, data: user });
});

export default router;
