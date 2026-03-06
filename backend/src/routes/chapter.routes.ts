// src/routes/chapter.routes.ts
import { Router } from "express";
import * as chapter from "../controllers/chapter.controller";
import { authMiddleware, optionalAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { uploadPages } from "../middleware/upload.middleware";
import { uploadLimiter } from "../middleware/rateLimit.middleware";

const router = Router();

router.get("/:id", optionalAuth, chapter.getChapter);
router.post("/", authMiddleware, requireRole("AUTHOR", "ADMIN"), uploadLimiter, uploadPages, chapter.uploadChapter);
router.put("/:id", authMiddleware, requireRole("AUTHOR", "ADMIN"), chapter.updateChapter);
router.delete("/:id", authMiddleware, requireRole("AUTHOR", "ADMIN"), chapter.deleteChapter);
router.post("/:id/read", authMiddleware, chapter.markChapterRead);

export default router;
