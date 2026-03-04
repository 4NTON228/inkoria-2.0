import Redis from "ioredis";

export const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");
export const redisSub = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

redis.on("connect", () => console.log("  ✅ Redis подключён"));
redis.on("error", (err) => console.error("  ❌ Redis ошибка:", err.message));
