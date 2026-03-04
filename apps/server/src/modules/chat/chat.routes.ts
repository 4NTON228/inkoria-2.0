import { Router, Request, Response } from "express";
import { prisma } from "../../lib/prisma";
import { authenticate } from "../../middleware/authenticate";

const router = Router();

// GET /api/v1/chat/rooms — мои чат-комнаты
router.get("/rooms", authenticate, async (req: Request, res: Response) => {
  const rooms = await prisma.chatMember.findMany({
    where: { userId: req.user!.sub },
    include: {
      chatRoom: {
        include: {
          members: { include: { user: { select: { id: true, username: true, displayName: true, avatar: true } } }, take: 5 },
          messages: { orderBy: { createdAt: "desc" }, take: 1, include: { sender: { select: { username: true } } } },
          _count: { select: { members: true } },
        },
      },
    },
    orderBy: { chatRoom: { createdAt: "desc" } },
  });

  res.json({ ok: true, data: rooms.map((r) => r.chatRoom) });
});

// POST /api/v1/chat/rooms — создать комнату (ЛС или группу)
router.post("/rooms", authenticate, async (req: Request, res: Response) => {
  const { type, name, targetUserId } = req.body;

  if (type === "DIRECT") {
    if (!targetUserId) return res.status(400).json({ ok: false, error: { code: "НУЖЕН_TARGET_USER" } });

    // Проверить нет ли уже ЛС с этим пользователем
    const existing = await prisma.chatRoom.findFirst({
      where: {
        type: "DIRECT",
        AND: [
          { members: { some: { userId: req.user!.sub } } },
          { members: { some: { userId: targetUserId } } },
        ],
      },
    });

    if (existing) return res.json({ ok: true, data: existing });

    const room = await prisma.chatRoom.create({
      data: {
        type: "DIRECT",
        members: {
          create: [{ userId: req.user!.sub }, { userId: targetUserId }],
        },
      },
      include: { members: { include: { user: { select: { id: true, username: true, displayName: true, avatar: true } } } } },
    });

    return res.status(201).json({ ok: true, data: room });
  }

  if (type === "GROUP") {
    const room = await prisma.chatRoom.create({
      data: {
        type: "GROUP",
        name: name || "Новая группа",
        members: { create: [{ userId: req.user!.sub }] },
      },
    });
    return res.status(201).json({ ok: true, data: room });
  }

  res.status(400).json({ ok: false, error: { code: "НЕВЕРНЫЙ_ТИП_КОМНАТЫ" } });
});

// GET /api/v1/chat/manga/:mangaId — чат по манге
router.get("/manga/:mangaId", authenticate, async (req: Request, res: Response) => {
  const room = await prisma.chatRoom.findUnique({ where: { mangaId: req.params.mangaId } });
  if (!room) return res.status(404).json({ ok: false, error: { code: "ЧАТ_НЕ_НАЙДЕН" } });
  res.json({ ok: true, data: room });
});

export default router;
