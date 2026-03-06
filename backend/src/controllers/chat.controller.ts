// src/controllers/chat.controller.ts
import { Response } from "express";
import { prisma } from "../config/db";
import { AuthRequest } from "../utils/types";
import { sendSuccess, sendError } from "../utils/helpers";
import { chatService } from "../services/chat.service";

export const getRooms = async (req: AuthRequest, res: Response) => {
  try {
    const rooms = await chatService.getRooms(req.user!.userId);
    return sendSuccess(res, rooms);
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const getRoomMessages = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { before, limit } = req.query;

    const canAccess = await chatService.canAccessRoom(req.user!.userId, id);
    if (!canAccess) return sendError(res, "Access denied", 403);

    const messages = await chatService.getMessages(
      id,
      parseInt(limit as string) || 50,
      before as string
    );

    return sendSuccess(res, messages.reverse());
  } catch (err) {
    return sendError(res, "Internal server error", 500);
  }
};

export const createPrivateChat = async (req: AuthRequest, res: Response) => {
  try {
    const { targetUserId } = req.body;
    if (!targetUserId) return sendError(res, "targetUserId is required", 400);
    if (targetUserId === req.user!.userId) return sendError(res, "Cannot chat with yourself", 400);

    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) return sendError(res, "User not found", 404);

    const room = await chatService.createPrivateRoom(req.user!.userId, targetUserId);
    return sendSuccess(res, room, 201);
  } catch (err) {
    return sendError(res, "Failed to create private chat", 500);
  }
};

export const deleteMessage = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const message = await prisma.message.findUnique({ where: { id } });
    if (!message) return sendError(res, "Message not found", 404);

    // Только автор, мод или админ
    const isOwner = message.userId === req.user!.userId;
    const isMod = req.user!.role === "MODERATOR" || req.user!.role === "ADMIN";
    if (!isOwner && !isMod) return sendError(res, "Not authorized", 403);

    await prisma.message.update({
      where: { id },
      data: { isDeleted: true },
    });

    return sendSuccess(res, { deleted: true });
  } catch (err) {
    return sendError(res, "Failed to delete message", 500);
  }
};
