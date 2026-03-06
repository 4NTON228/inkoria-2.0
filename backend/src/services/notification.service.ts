// src/services/notification.service.ts
import { prisma } from "../config/db";
import { redis } from "../config/redis";

class NotificationService {
  /**
   * Создать уведомление и опубликовать через Redis pub/sub
   */
  async send(userId: string, type: string, message: string, data?: Record<string, unknown>) {
    const notification = await prisma.notification.create({
      data: { userId, type, message, data: data || {} },
    });

    // Pub/sub для real-time доставки через Socket.io
    await redis.publish(
      "notifications",
      JSON.stringify({ userId, notification })
    );

    return notification;
  }

  /**
   * Получить уведомления пользователя
   */
  async getForUser(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.notification.count({ where: { userId } }),
    ]);
    return { notifications, total };
  }

  /**
   * Пометить как прочитанное
   */
  async markRead(userId: string, notificationId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
  }

  /**
   * Пометить все как прочитанные
   */
  async markAllRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  /**
   * Количество непрочитанных
   */
  async unreadCount(userId: string) {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  }
}

export const notificationService = new NotificationService();
