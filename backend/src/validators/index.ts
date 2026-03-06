// src/validators/index.ts
import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Некорректный email"),
  username: z
    .string()
    .min(3, "Минимум 3 символа")
    .max(30, "Максимум 30 символов")
    .regex(/^[a-zA-Z0-9_]+$/, "Только латиница, цифры и _"),
  password: z
    .string()
    .min(8, "Минимум 8 символов")
    .regex(/[A-Z]/, "Нужна хотя бы одна заглавная буква")
    .regex(/[0-9]/, "Нужна хотя бы одна цифра"),
  displayName: z.string().min(1).max(50).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createMangaSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  genres: z.array(z.string()).min(1, "Выберите хотя бы один жанр"),
  isAdult: z.coerce.boolean().optional().default(false),
});

export const updateMangaSchema = createMangaSchema.partial();

export const createChapterSchema = z.object({
  mangaId: z.string().cuid(),
  number: z.coerce.number().positive(),
  title: z.string().max(200).optional(),
  isPremium: z.coerce.boolean().optional().default(false),
  earlyAccessDate: z.string().datetime().optional(),
});

export const rateMangaSchema = z.object({
  rating: z.coerce.number().min(1).max(10),
});

export const sendMessageSchema = z.object({
  roomId: z.string(),
  content: z.string().min(1).max(2000),
  replyToId: z.string().optional(),
});

export const donateSchema = z.object({
  amount: z.coerce.number().min(1).max(10000),
  message: z.string().max(500).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateMangaInput = z.infer<typeof createMangaSchema>;
