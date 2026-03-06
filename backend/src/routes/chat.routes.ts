// src/routes/chat.routes.ts
import { Router } from "express";
import * as chat from "../controllers/chat.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";

const router = Router();

router.get("/rooms", authMiddleware, chat.getRooms);
router.get("/rooms/:id/messages", authMiddleware, chat.getRoomMessages);
router.post("/private", authMiddleware, chat.createPrivateChat);
router.delete("/messages/:id", authMiddleware, chat.deleteMessage);

export default router;
