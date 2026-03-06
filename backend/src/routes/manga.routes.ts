// src/routes/manga.routes.ts
import { Router } from "express";
import * as manga from "../controllers/manga.controller";
import { authMiddleware, optionalAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validate } from "../middleware/validate.middleware";
import { uploadCover } from "../middleware/upload.middleware";
import { rateMangaSchema } from "../validators";

const router = Router();

router.get("/", manga.listManga);
router.get("/trending", manga.getTrending);
router.get("/recommendations", authMiddleware, manga.getRecommendations);
router.get("/:slug", optionalAuth, manga.getManga);

router.post("/", authMiddleware, requireRole("AUTHOR", "ADMIN"), uploadCover, manga.createManga);
router.put("/:id", authMiddleware, requireRole("AUTHOR", "ADMIN"), uploadCover, manga.updateManga);
router.delete("/:id", authMiddleware, requireRole("AUTHOR", "ADMIN"), manga.deleteManga);

router.post("/:id/rate", authMiddleware, validate(rateMangaSchema), manga.rateManga);

export default router;
