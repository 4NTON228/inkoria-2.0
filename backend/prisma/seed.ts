// prisma/seed.ts
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ── Жанры ──
  const genres = [
    { name: "Shounen", slug: "shounen" },
    { name: "Shoujo", slug: "shoujo" },
    { name: "Seinen", slug: "seinen" },
    { name: "Josei", slug: "josei" },
    { name: "Action", slug: "action" },
    { name: "Romance", slug: "romance" },
    { name: "Fantasy", slug: "fantasy" },
    { name: "Horror", slug: "horror" },
    { name: "Comedy", slug: "comedy" },
    { name: "Sci-Fi", slug: "sci-fi" },
    { name: "Slice of Life", slug: "slice-of-life" },
    { name: "Mystery", slug: "mystery" },
    { name: "Isekai", slug: "isekai" },
    { name: "Mecha", slug: "mecha" },
    { name: "Sports", slug: "sports" },
  ];

  for (const g of genres) {
    await prisma.genre.upsert({
      where: { slug: g.slug },
      update: {},
      create: g,
    });
  }
  console.log(`✅ ${genres.length} genres seeded`);

  // ── Достижения (10 базовых) ──
  const achievements = [
    { slug: "first-read", name: "Первая Глава", description: "Прочитай свою первую главу", icon: "📖", xpReward: 50, condition: { type: "chapters_read", count: 1 } },
    { slug: "bookworm-10", name: "Книжный Червь", description: "Прочитай 10 глав", icon: "🐛", xpReward: 100, condition: { type: "chapters_read", count: 10 } },
    { slug: "bookworm-100", name: "Библиотекарь", description: "Прочитай 100 глав", icon: "📚", xpReward: 500, condition: { type: "chapters_read", count: 100 } },
    { slug: "streak-7", name: "Неделя Стрика", description: "Логинься 7 дней подряд", icon: "🔥", xpReward: 200, condition: { type: "streak", count: 7 } },
    { slug: "streak-30", name: "Месяц Стрика", description: "Логинься 30 дней подряд", icon: "💎", xpReward: 1000, condition: { type: "streak", count: 30 } },
    { slug: "first-comment", name: "Голос Читателя", description: "Отправь первое сообщение в чат", icon: "💬", xpReward: 25, condition: { type: "messages_sent", count: 1 } },
    { slug: "social-50", name: "Социальная Бабочка", description: "Отправь 50 сообщений", icon: "🦋", xpReward: 150, condition: { type: "messages_sent", count: 50 } },
    { slug: "level-10", name: "Новичок+", description: "Достигни 10 уровня", icon: "⭐", xpReward: 300, condition: { type: "level", count: 10 } },
    { slug: "first-donate", name: "Покровитель", description: "Сделай первый донат автору", icon: "💝", xpReward: 100, condition: { type: "donations_given", count: 1 } },
    { slug: "subscriber", name: "Подписчик", description: "Оформи подписку", icon: "👑", xpReward: 200, condition: { type: "subscription", count: 1 } },
  ];

  for (const a of achievements) {
    await prisma.achievement.upsert({
      where: { slug: a.slug },
      update: {},
      create: a,
    });
  }
  console.log(`✅ ${achievements.length} achievements seeded`);

  // ── Тестовые пользователи ──
  const passwordHash = await bcrypt.hash("Admin123!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@inkoria.com" },
    update: {},
    create: {
      email: "admin@inkoria.com",
      username: "admin",
      passwordHash,
      displayName: "Администратор",
      role: Role.ADMIN,
      xp: 5000,
      level: 8,
    },
  });

  const authorHash = await bcrypt.hash("Author123!", 12);
  const author = await prisma.user.upsert({
    where: { email: "author@inkoria.com" },
    update: {},
    create: {
      email: "author@inkoria.com",
      username: "mangaka_pro",
      passwordHash: authorHash,
      displayName: "Manga Pro",
      role: Role.AUTHOR,
      penName: "MangaPro",
      portfolio: "https://portfolio.example.com",
      xp: 2500,
      level: 5,
    },
  });

  const readerHash = await bcrypt.hash("Reader123!", 12);
  const reader = await prisma.user.upsert({
    where: { email: "reader@inkoria.com" },
    update: {},
    create: {
      email: "reader@inkoria.com",
      username: "reader_kun",
      passwordHash: readerHash,
      displayName: "Reader-kun",
      role: Role.USER,
      xp: 500,
      level: 3,
    },
  });

  console.log("✅ Test users seeded");

  // ── Глобальный чат ──
  await prisma.chatRoom.upsert({
    where: { id: "global-chat" },
    update: {},
    create: {
      id: "global-chat",
      name: "Общий чат",
      type: "GLOBAL",
    },
  });

  // ── Жанровые чаты ──
  const allGenres = await prisma.genre.findMany();
  for (const genre of allGenres) {
    const roomId = `genre-${genre.slug}`;
    await prisma.chatRoom.upsert({
      where: { id: roomId },
      update: {},
      create: {
        id: roomId,
        name: `#${genre.slug}`,
        type: "GENRE",
        genreId: genre.id,
      },
    });
  }
  console.log("✅ Chat rooms seeded");

  console.log("🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
