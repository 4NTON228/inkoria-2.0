import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import dotenv from "dotenv";

dotenv.config();

import authRoutes from "./modules/auth/auth.routes";
import mangaRoutes from "./modules/manga/manga.routes";
import chatRoutes from "./modules/chat/chat.routes";
import gamifyRoutes from "./modules/gamification/gamify.routes";
import { initChatGateway } from "./modules/chat/chat.gateway";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const server = http.createServer(app);

// Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  },
});

// ─── Middleware ───
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Статика для загруженных файлов
app.use("/uploads", express.static(path.join(process.cwd(), process.env.UPLOAD_DIR || "./uploads")));

// ─── Маршруты ───
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "Inkoria API",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/manga", mangaRoutes);
app.use("/api/v1/chat", chatRoutes);
app.use("/api/v1/gamify", gamifyRoutes);

// ─── Обработка ошибок ───
app.use(errorHandler);

// ─── WebSocket чат ───
initChatGateway(io);

// ─── Запуск ───
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════╗
  ║          ⬡  I N K O R I A               ║
  ╠═══════════════════════════════════════════╣
  ║  API:       http://localhost:${PORT}/api/health  ║
  ║  WebSocket: ws://localhost:${PORT}              ║
  ║  Режим:     ${(process.env.NODE_ENV || "development").padEnd(28)}║
  ╚═══════════════════════════════════════════╝
  `);
});

export default app;
