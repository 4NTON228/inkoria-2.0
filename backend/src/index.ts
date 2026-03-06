// src/index.ts
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { apiLimiter } from "./middleware/rateLimit.middleware";
import { stripeWebhook } from "./controllers/payment.controller";
import { initSocketServer } from "./socket";
import { setupCronJobs } from "./jobs";

// Routes
import authRoutes from "./routes/auth.routes";
import mangaRoutes from "./routes/manga.routes";
import chapterRoutes from "./routes/chapter.routes";
import chatRoutes from "./routes/chat.routes";
import userRoutes from "./routes/user.routes";
import paymentRoutes from "./routes/payment.routes";

const app = express();
const server = http.createServer(app);

// ── Stripe webhook (нужен raw body, до json middleware) ──
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), stripeWebhook);

// ── Middleware ──
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGINS.split(","),
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(apiLimiter);

// ── Health check ──
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── Routes ──
app.use("/api/auth", authRoutes);
app.use("/api/manga", mangaRoutes);
app.use("/api/chapters", chapterRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/user", userRoutes);
app.use("/api/payments", paymentRoutes);

// ── 404 handler ──
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// ── Error handler ──
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, error: "Internal server error" });
});

// ── Socket.io ──
const io = initSocketServer(server);

// ── Start ──
async function start() {
  try {
    await setupCronJobs();

    server.listen(env.PORT, () => {
      console.log(`
╔══════════════════════════════════════════╗
║         🎨 INKORIA API Server            ║
║  Port: ${env.PORT}                              ║
║  Env:  ${env.NODE_ENV.padEnd(33)}║
╚══════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

start();

export { app, server, io };
