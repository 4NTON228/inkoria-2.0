import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authenticate, optionalAuth } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/rbac";
import { validate } from "../../middleware/validate";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

// Настройка загрузки файлов (локально; в продакшене — S3)
const uploadDir = process.env.UPLOAD_DIR || "./uploads";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(path.join(uploadDir, "covers"))) fs.mkdirSync(path.join(uploadDir, "covers"), { recursive: true });
if (!fs.existsSync(path.join(uploadDir, "pages"))) fs.mkdirSync(path.join(uploadDir, "pages"), { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(uploadDir, "covers")),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (_r, f, cb) => f.mimetype.startsWith("image/") ? cb(null, true) : cb(new Error("ТОЛЬКО_ИЗОБРАЖЕНИЯ")) });

const pageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(uploadDir, "pages")),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname)}`),
});
const uploadPages = multer({ storage: pageStorage, limits: { fileSize: 5 * 1024 * 1024 } });

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-zа-яё0-9\s-]/gi, "").replace(/\s+/g, "-").slice(0, 80) + "-" + Date.now().toString(36);
}

// GET /api/v1/manga — каталог
router.get("/", optionalAuth, async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const genre = req.query.genre as string | undefined;
  const status = req.query.status as string | undefined;
  const search = req.query.search as string | undefined;
  const sort = (req.query.sort as string) || "newest";

  const where: any = {};
  // Не показывать черновики в каталоге
  if (!req.user || req.user.role === "USER") {
    where.status = { not: "DRAFT" };
  }
  if (genre) where.genres = { some: { genre: { slug: genre } } };
  if (status && status !== "all") where.status = status;
  if (search) where.title = { contains: search, mode: "insensitive" };

  const orderBy =
    sort === "popular" ? { viewCount: "desc" as const } :
    sort === "rating" ? { likeCount: "desc" as const } :
    sort === "oldest" ? { createdAt: "asc" as const } :
    { createdAt: "desc" as const };

  const [mangas, total] = await Promise.all([
    prisma.manga.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
        genres: { include: { genre: true } },
        _count: { select: { chapters: true, bookmarks: true } },
      },
    }),
    prisma.manga.count({ where }),
  ]);

  res.json({ ok: true, data: mangas, meta: { page, perPage: limit, total, totalPages: Math.ceil(total / limit) } });
});

// GET /api/v1/manga/trending
router.get("/trending", async (_req: Request, res: Response) => {
  const mangas = await prisma.manga.findMany({
    where: { status: { in: ["ONGOING", "COMPLETED"] } },
    orderBy: { viewCount: "desc" },
    take: 20,
    include: {
      author: { select: { id: true, username: true, displayName: true, avatar: true } },
      genres: { include: { genre: true } },
    },
  });
  res.json({ ok: true, data: mangas });
});

// GET /api/v1/manga/:slug — детали манги
router.get("/:slug", optionalAuth, async (req: Request, res: Response) => {
  const manga = await prisma.manga.findUnique({
    where: { slug: req.params.slug },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatar: true, bio: true } },
      genres: { include: { genre: true } },
      chapters: {
        where: { publishedAt: { not: null } },
        orderBy: { number: "asc" },
        select: { id: true, number: true, title: true, isPremium: true, isEarlyAccess: true, coinPrice: true, viewCount: true, publishedAt: true },
      },
      _count: { select: { bookmarks: true, comments: true, ratings: true } },
    },
  });

  if (!manga) return res.status(404).json({ ok: false, error: { code: "НЕ_НАЙДЕНО" } });

  // +1 просмотр
  await prisma.manga.update({ where: { id: manga.id }, data: { viewCount: { increment: 1 } } });

  // Если авторизован — проверить закладку и оценку
  let userBookmark = null;
  let userRating = null;
  if (req.user) {
    userBookmark = await prisma.bookmark.findUnique({ where: { userId_mangaId: { userId: req.user.sub, mangaId: manga.id } } });
    userRating = await prisma.rating.findUnique({ where: { userId_mangaId: { userId: req.user.sub, mangaId: manga.id } } });
  }

  // Средний рейтинг
  const avgRating = await prisma.rating.aggregate({ where: { mangaId: manga.id }, _avg: { score: true } });

  res.json({
    ok: true,
    data: {
      ...manga,
      averageRating: avgRating._avg.score || 0,
      isBookmarked: !!userBookmark,
      userRating: userRating?.score || null,
    },
  });
});

// POST /api/v1/manga — создать
const createSchema = z.object({
  title: z.string().min(1).max(200),
  synopsis: z.string().min(10).max(5000),
  genreIds: z.string().transform((s) => s.split(",").filter(Boolean)),
  isNSFW: z.string().optional().transform((s) => s === "true"),
});

router.post("/", authenticate, requireRole("AUTHOR", "ADMIN"), upload.single("cover"), async (req: Request, res: Response) => {
  try {
    const data = createSchema.parse(req.body);
    const coverImage = req.file ? `/uploads/covers/${req.file.filename}` : "";

    const manga = await prisma.manga.create({
      data: {
        title: data.title,
        slug: slugify(data.title),
        synopsis: data.synopsis,
        coverImage,
        isNSFW: data.isNSFW,
        authorId: req.user!.sub,
        genres: { create: data.genreIds.map((genreId: string) => ({ genreId })) },
      },
      include: { genres: { include: { genre: true } } },
    });

    // Автоматически создать чат-комнату для манги
    await prisma.chatRoom.create({
      data: { name: `Обсуждение: ${data.title}`, type: "MANGA_DISCUSSION", mangaId: manga.id },
    });

    res.status(201).json({ ok: true, data: manga });
  } catch (err: any) {
    if (err.name === "ZodError") return res.status(400).json({ ok: false, error: { code: "ОШИБКА_ВАЛИДАЦИИ", details: err.errors } });
    console.error(err);
    res.status(500).json({ ok: false, error: { code: "ВНУТРЕННЯЯ_ОШИБКА" } });
  }
});

// POST /api/v1/manga/:mangaId/chapters — загрузить главу
router.post("/:mangaId/chapters", authenticate, requireRole("AUTHOR", "ADMIN"), uploadPages.array("pages", 100), async (req: Request, res: Response) => {
  try {
    const { mangaId } = req.params;
    const { number, title, isPremium, coinPrice } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!files?.length) return res.status(400).json({ ok: false, error: { code: "НЕТ_СТРАНИЦ" } });

    const manga = await prisma.manga.findUnique({ where: { id: mangaId } });
    if (!manga || (manga.authorId !== req.user!.sub && req.user!.role !== "ADMIN")) {
      return res.status(403).json({ ok: false, error: { code: "НЕ_ВЛАДЕЛЕЦ" } });
    }

    const chapter = await prisma.chapter.create({
      data: {
        number: parseFloat(number),
        title: title || `Глава ${number}`,
        authorId: req.user!.sub,
        mangaId,
        isPremium: isPremium === "true",
        coinPrice: parseInt(coinPrice) || 0,
        publishedAt: new Date(),
      },
    });

    // Создать записи страниц
    await prisma.page.createMany({
      data: files.map((file, index) => ({
        number: index + 1,
        imageUrl: `/uploads/pages/${file.filename}`,
        chapterId: chapter.id,
      })),
    });

    // Уведомить подписчиков
    const bookmarkUsers = await prisma.bookmark.findMany({ where: { mangaId }, select: { userId: true } });
    if (bookmarkUsers.length > 0) {
      await prisma.notification.createMany({
        data: bookmarkUsers.map((b) => ({
          userId: b.userId,
          type: "NEW_CHAPTER",
          title: `Новая глава: ${manga.title}`,
          body: `Глава ${number}: ${title || ""}`,
          link: `/manga/${manga.slug}/read/${number}`,
        })),
      });
    }

    res.status(201).json({ ok: true, data: { chapter, pageCount: files.length } });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ ok: false, error: { code: "ВНУТРЕННЯЯ_ОШИБКА" } });
  }
});

// GET /api/v1/manga/:mangaId/chapters/:number — читать главу
router.get("/:mangaId/chapters/:number", optionalAuth, async (req: Request, res: Response) => {
  const chapter = await prisma.chapter.findFirst({
    where: { mangaId: req.params.mangaId, number: parseFloat(req.params.number) },
    include: {
      pages: { orderBy: { number: "asc" } },
      manga: { select: { title: true, slug: true } },
    },
  });

  if (!chapter) return res.status(404).json({ ok: false, error: { code: "НЕ_НАЙДЕНО" } });

  // +1 просмотр
  await prisma.chapter.update({ where: { id: chapter.id }, data: { viewCount: { increment: 1 } } });

  // Обновить историю чтения
  if (req.user) {
    await prisma.readHistory.upsert({
      where: { userId_chapterId: { userId: req.user.sub, chapterId: chapter.id } },
      update: { lastPage: 1, updatedAt: new Date() },
      create: { userId: req.user.sub, chapterId: chapter.id },
    });
  }

  res.json({ ok: true, data: chapter });
});

// POST /api/v1/manga/:id/bookmark — переключить закладку
router.post("/:id/bookmark", authenticate, async (req: Request, res: Response) => {
  const existing = await prisma.bookmark.findUnique({
    where: { userId_mangaId: { userId: req.user!.sub, mangaId: req.params.id } },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { userId_mangaId: { userId: req.user!.sub, mangaId: req.params.id } } });
    return res.json({ ok: true, data: { bookmarked: false } });
  }

  await prisma.bookmark.create({ data: { userId: req.user!.sub, mangaId: req.params.id } });
  res.json({ ok: true, data: { bookmarked: true } });
});

// POST /api/v1/manga/:id/rate — оценить
router.post("/:id/rate", authenticate, async (req: Request, res: Response) => {
  const score = parseInt(req.body.score);
  if (!score || score < 1 || score > 10) return res.status(400).json({ ok: false, error: { code: "ОЦЕНКА_1_10" } });

  const rating = await prisma.rating.upsert({
    where: { userId_mangaId: { userId: req.user!.sub, mangaId: req.params.id } },
    update: { score },
    create: { userId: req.user!.sub, mangaId: req.params.id, score },
  });
  res.json({ ok: true, data: rating });
});

export default router;
