// src/routes/user.routes.ts
import { Router } from "express";
import * as user from "../controllers/user.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// Публичные
router.get("/profile/:username", user.getProfile);
router.get("/leaderboard", user.getLeaderboard);
router.get("/achievements", user.getAchievements);

// Auth required
router.put("/profile", authMiddleware, user.updateProfile);
router.get("/my-achievements", authMiddleware, user.getUserAchievements);
router.post("/daily-reward", authMiddleware, user.claimDailyReward);
router.get("/notifications", authMiddleware, user.getNotifications);
router.put("/notifications/:id/read", authMiddleware, user.markNotificationRead);
router.put("/notifications/read-all", authMiddleware, user.markAllNotificationsRead);
router.post("/subscribe/:mangaId", authMiddleware, user.subscribeManga);
router.delete("/subscribe/:mangaId", authMiddleware, user.unsubscribeManga);

export default router;
