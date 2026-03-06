// src/socket/index.ts
import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { redis } from "../config/redis";
import { redisSub } from "../config/redis";
import { prisma } from "../config/db";
import { chatService } from "../services/chat.service";
import { addXP } from "../services/xp.service";
import { AuthSocket, JwtPayload } from "../utils/types";
import { sanitizeInput } from "../utils/helpers";

export function initSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGINS.split(","),
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  // ── Auth middleware для сокетов ──
  io.use(async (socket: AuthSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(" ")[1];
      if (!token) return next(new Error("Authentication required"));

      const isBlacklisted = await redis.get(`bl:${token}`);
      if (isBlacklisted) return next(new Error("Token revoked"));

      const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      socket.userId = payload.userId;
      socket.role = payload.role;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  // ── Redis subscriber для межинстансной синхронизации ──
  redisSub.subscribe("chat:message", "notifications");

  redisSub.on("message", (channel, data) => {
    try {
      const parsed = JSON.parse(data);

      if (channel === "chat:message") {
        io.to(parsed.roomId).emit("new_message", parsed.message);
      }

      if (channel === "notifications") {
        const { userId, notification } = parsed;
        io.to(`user:${userId}`).emit("notification", notification);
      }
    } catch (err) {
      console.error("Redis message parse error:", err);
    }
  });

  // ── Connection handler ──
  io.on("connection", (socket: AuthSocket) => {
    const userId = socket.userId!;
    console.log(`🔌 User connected: ${userId}`);

    // Подключаем к персональной комнате для уведомлений
    socket.join(`user:${userId}`);

    // Обновляем онлайн-присутствие
    redis.setex(`presence:${userId}`, 30, "1");

    // ── Heartbeat (пинг каждые 20 сек от клиента) ──
    socket.on("heartbeat", () => {
      redis.setex(`presence:${userId}`, 30, "1");
    });

    // ── Вход в чат-комнату ──
    socket.on("join_room", async ({ roomId }: { roomId: string }) => {
      const canAccess = await chatService.canAccessRoom(userId, roomId);
      if (!canAccess) {
        return socket.emit("error", { message: "Access denied" });
      }

      await socket.join(roomId);
      await redis.sadd(`room:${roomId}:online`, userId);

      // Уведомляем остальных
      io.to(roomId).emit("user_online", { userId, roomId });

      // Отправляем последние сообщения
      const messages = await chatService.getMessages(roomId, 50);
      socket.emit("message_history", messages.reverse());

      // Отправляем список онлайн
      const onlineUsers = await redis.smembers(`room:${roomId}:online`);
      socket.emit("online_users", { roomId, users: onlineUsers });
    });

    // ── Выход из комнаты ──
    socket.on("leave_room", async ({ roomId }: { roomId: string }) => {
      await socket.leave(roomId);
      await redis.srem(`room:${roomId}:online`, userId);
      io.to(roomId).emit("user_offline", { userId, roomId });
    });

    // ── Отправка сообщения ──
    socket.on("send_message", async ({ roomId, content, replyToId }: {
      roomId: string;
      content: string;
      replyToId?: string;
    }) => {
      // Rate limiting: 5 сообщений за 10 секунд
      const rlKey = `rl:chat:${userId}`;
      const count = await redis.incr(rlKey);
      if (count === 1) await redis.expire(rlKey, 10);
      if (count > 5) {
        return socket.emit("error", { message: "Слишком быстро! Подождите немного." });
      }

      // Проверка доступа
      const canAccess = await chatService.canAccessRoom(userId, roomId);
      if (!canAccess) {
        return socket.emit("error", { message: "Access denied" });
      }

      // Санитизация
      const sanitized = sanitizeInput(content);
      if (!sanitized.trim()) return;

      // Спам-фильтр
      if (chatService.isSpam(sanitized)) {
        return socket.emit("error", { message: "Сообщение заблокировано" });
      }

      // Сохраняем в БД
      const message = await prisma.message.create({
        data: { roomId, userId, content: sanitized, replyToId },
        include: {
          user: {
            select: {
              id: true, username: true, displayName: true,
              avatar: true, isVIP: true, level: true, role: true,
            },
          },
          replyTo: {
            include: { user: { select: { username: true } } },
          },
        },
      });

      // Публикуем через Redis (для multi-instance)
      await redis.publish("chat:message", JSON.stringify({ roomId, message }));

      // XP за сообщение (раз в день)
      const xpKey = `xp:chat:${userId}:${new Date().toISOString().split("T")[0]}`;
      const hasXP = await redis.get(xpKey);
      if (!hasXP) {
        await addXP(userId, 5, "CHAT_MESSAGE");
        await redis.set(xpKey, "1", "EX", 86400);
      }
    });

    // ── Typing indicator ──
    socket.on("typing_start", ({ roomId }) => {
      socket.to(roomId).emit("user_typing", { userId, roomId });
    });

    socket.on("typing_stop", ({ roomId }) => {
      socket.to(roomId).emit("user_stopped_typing", { userId, roomId });
    });

    // ── Disconnect ──
    socket.on("disconnect", async () => {
      console.log(`🔌 User disconnected: ${userId}`);
      await redis.del(`presence:${userId}`);

      // Удаляем из всех комнат
      const rooms = Array.from(socket.rooms);
      for (const roomId of rooms) {
        if (roomId === socket.id || roomId === `user:${userId}`) continue;
        await redis.srem(`room:${roomId}:online`, userId);
        io.to(roomId).emit("user_offline", { userId, roomId });
      }
    });
  });

  return io;
}
