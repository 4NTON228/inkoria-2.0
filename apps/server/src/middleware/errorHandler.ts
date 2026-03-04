import { Request, Response, NextFunction } from "express";

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error("❌ Ошибка:", err.message);

  if (err.name === "ZodError") {
    return res.status(400).json({ ok: false, error: { code: "ОШИБКА_ВАЛИДАЦИИ", message: err.message } });
  }

  res.status(500).json({
    ok: false,
    error: {
      code: "ВНУТРЕННЯЯ_ОШИБКА",
      message: process.env.NODE_ENV === "development" ? err.message : "Внутренняя ошибка сервера",
    },
  });
}
