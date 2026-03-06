// src/services/chat.service.ts
import { prisma } from "../config/db";
import { redis } from "../config/redis";

class ChatService {
  /**
   * Список доступных комнат для пользователя
   */
  async getRooms(userId: string) {
    const rooms = await prisma.chatRoom.findMany({
      where: {
        OR: [
          { type: "GLOBAL" },
          { type: "GENRE" },
          { type: "MANGA_SERIES" },
          { members: { some: { userId } } },
        ],
      },
      include: {
        _count: { select: { messages: true, members: true } },
      },
      orderBy: { name: "asc" },
    });

    // Добавляем онлайн-счётчик из Redis
    const roomsWithOnline = await Promise.all(
      rooms.map(async (room) => {
        const onlineCount = await redis.scard(`room:${room.id}:online`);
        return { ...room, onlineCount: Number(onlineCount) };
      })
    );

    return roomsWithOnline;
  }

  /**
   * История сообщений комнаты
   */
  async getMessages(roomId: string, limit = 50, before?: string) {
    const where: any = { roomId, isDeleted: false };
    if (before) {
      where.createdAt = { lt: new Date(before) };
    }

    return prisma.message.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
            isVIP: true,
            level: true,
            role: true,
          },
        },
        replyTo: {
          include: {
            user: { select: { username: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  /**
   * Проверка доступа к комнате
   */
  async canAccessRoom(userId: string, roomId: string): Promise<boolean> {
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
    if (!room) return false;

    // Публичные комнаты доступны всем
    if (room.type === "GLOBAL" || room.type === "GENRE" || room.type === "MANGA_SERIES") {
      return true;
    }

    // Приватные — только участникам
    const membership = await prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });

    return !!membership;
  }

  /**
   * Создать приватный чат
   */
  async createPrivateRoom(userId1: string, userId2: string) {
    // Проверяем — может уже есть
    const existing = await prisma.chatRoom.findFirst({
      where: {
        type: "PRIVATE",
        AND: [
          { members: { some: { userId: userId1 } } },
          { members: { some: { userId: userId2 } } },
        ],
      },
    });

    if (existing) return existing;

    const [user1, user2] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId1 }, select: { username: true } }),
      prisma.user.findUnique({ where: { id: userId2 }, select: { username: true } }),
    ]);

    const room = await prisma.chatRoom.create({
      data: {
        name: `${user1?.username}_${user2?.username}`,
        type: "PRIVATE",
        members: {
          create: [{ userId: userId1 }, { userId: userId2 }],
        },
      },
    });

    return room;
  }

  /**
   * Проверка на спам (простая)
   */
  isSpam(content: string): boolean {
    const banned = ["spam", "http://malicious", "купи сейчас"];
    const lower = content.toLowerCase();
    return banned.some((w) => lower.includes(w));
  }
}

export const chatService = new ChatService();
