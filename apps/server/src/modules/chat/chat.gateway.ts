import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import { redis } from "../../lib/redis";

export function initChatGateway(io: Server) {
  // JWT-авторизация при подключении
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("НЕТ_ТОКЕНА"));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as any;
      socket.data.userId = payload.sub;
      socket.data.username = payload.username;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error("НЕВАЛИДНЫЙ_ТОКЕН"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId;
    console.log(`  🔌 Подключён: ${socket.data.username}`);

    // Подключить ко всем комнатам пользователя
    const rooms = await prisma.chatMember.findMany({
      where: { userId },
      select: { chatRoomId: true },
    });
    rooms.forEach((r) => socket.join(r.chatRoomId));

    // Онлайн-статус
    await redis.sadd("online_users", userId);
    io.emit("user_online", { userId, isOnline: true });

    // ── Отправка сообщения ──
    socket.on("send_message", async (data, ack) => {
      const { chatRoomId, body, stickerId, replyToId } = data;

      if (!body?.trim() && !stickerId) return ack?.({ error: "ПУСТОЕ_СООБЩЕНИЕ" });
      if (body && body.length > 2000) return ack?.({ error: "МАКС_2000_СИМВОЛОВ" });

      // Rate limit
      const key = `rate:chat:${userId}`;
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 60);
      if (count > 30) return ack?.({ error: "ЛИМИТ_СООБЩЕНИЙ" });

      try {
        const message = await prisma.message.create({
          data: {
            body: body?.trim() || "",
            senderId: userId,
            chatRoomId,
            stickerId: stickerId || null,
            replyToId: replyToId || null,
          },
          include: {
            sender: {
              select: { id: true, username: true, displayName: true, avatar: true, vipTier: true },
            },
          },
        });

        io.to(chatRoomId).emit("new_message", message);
        ack?.({ ok: true, messageId: message.id });
      } catch (err) {
        ack?.({ error: "ОШИБКА_ОТПРАВКИ" });
      }
    });

    // ── Индикатор набора текста ──
    socket.on("typing", ({ chatRoomId }) => {
      socket.to(chatRoomId).emit("user_typing", {
        userId,
        username: socket.data.username,
        chatRoomId,
      });
    });

    // ── Загрузка истории сообщений ──
    socket.on("load_history", async ({ chatRoomId, cursor }, ack) => {
      try {
        const messages = await prisma.message.findMany({
          where: { chatRoomId, isDeleted: false },
          orderBy: { createdAt: "desc" },
          take: 50,
          ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
          include: {
            sender: {
              select: { id: true, username: true, displayName: true, avatar: true, vipTier: true },
            },
          },
        });
        ack?.({ messages: messages.reverse() });
      } catch {
        ack?.({ messages: [] });
      }
    });

    // ── Присоединиться к комнате ──
    socket.on("join_room", async ({ chatRoomId }, ack) => {
      try {
        // Проверить что комната существует
        const room = await prisma.chatRoom.findUnique({ where: { id: chatRoomId } });
        if (!room) return ack?.({ error: "КОМНАТА_НЕ_НАЙДЕНА" });

        // Добавить в участники если ещё нет
        await prisma.chatMember.upsert({
          where: { userId_chatRoomId: { userId, chatRoomId } },
          update: {},
          create: { userId, chatRoomId },
        });

        socket.join(chatRoomId);
        ack?.({ ok: true });
      } catch {
        ack?.({ error: "ОШИБКА_ВХОДА" });
      }
    });

    // ── Отметить прочитанным ──
    socket.on("mark_read", async ({ chatRoomId }) => {
      await prisma.chatMember.update({
        where: { userId_chatRoomId: { userId, chatRoomId } },
        data: { lastReadAt: new Date() },
      }).catch(() => {});
    });

    // ── Отключение ──
    socket.on("disconnect", async () => {
      await redis.srem("online_users", userId);
      io.emit("user_online", { userId, isOnline: false });
      console.log(`  🔌 Отключён: ${socket.data.username}`);
    });
  });
}
