// src/routes/manga.routes.ts
import { Router } from "express";
import * as manga from "../controllers/manga.controller";
import { authMiddleware, optionalAuth } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/role.middleware";
import { validate } from "../middleware/validate.middleware";
import { uploadCover } from "../middleware/upload.middleware";
import { 
  createMangaSchema, 
  updateMangaSchema, 
  rateMangaSchema,
  paginationSchema 
} from "../validators";

const router = Router();

// Публичные маршруты с валидацией пагинации
router.get("/", validate(paginationSchema), manga.listManga);
router.get("/trending", manga.getTrending);
router.get("/:slug", optionalAuth, manga.getManga);

// Защищенные маршруты
router.get("/recommendations", authMiddleware, manga.getRecommendations);

// Создание манги (с валидацией)
router.post("/", 
  authMiddleware, 
  requireRole("AUTHOR", "ADMIN"),
  validate(createMangaSchema),
  uploadCover, 
  manga.createManga
);

// Обновление манги (с валидацией)
router.put("/:id", 
  authMiddleware, 
  requireRole("AUTHOR", "ADMIN"),
  validate(updateMangaSchema),
  uploadCover, 
  manga.updateManga
);

// Удаление манги
router.delete("/:id", 
  authMiddleware, 
  requireRole("AUTHOR", "ADMIN"), 
  manga.deleteManga
);

// Оценка манги (с валидацией)
router.post("/:id/rate", 
  authMiddleware, 
  validate(rateMangaSchema), 
  manga.rateManga
);

export default router;