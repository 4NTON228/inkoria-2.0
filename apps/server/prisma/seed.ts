import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Начинаю сидирование базы данных...\n");

  // ─── Жанры ───
  const genres = [
    { name: "Сёнен", slug: "shonen", icon: "⚔️" },
    { name: "Сэйнэн", slug: "seinen", icon: "🎭" },
    { name: "Сёдзё", slug: "shojo", icon: "💕" },
    { name: "Экшен", slug: "action", icon: "💥" },
    { name: "Романтика", slug: "romance", icon: "❤️" },
    { name: "Фэнтези", slug: "fantasy", icon: "🧙" },
    { name: "Хоррор", slug: "horror", icon: "👻" },
    { name: "Комедия", slug: "comedy", icon: "😂" },
    { name: "Драма", slug: "drama", icon: "🎬" },
    { name: "Научная фантастика", slug: "sci-fi", icon: "🚀" },
    { name: "Повседневность", slug: "slice-of-life", icon: "☕" },
    { name: "Детектив", slug: "mystery", icon: "🔍" },
    { name: "Спорт", slug: "sports", icon: "⚽" },
    { name: "Исекай", slug: "isekai", icon: "🌀" },
    { name: "Меха", slug: "mecha", icon: "🤖" },
  ];

  for (const genre of genres) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: {},
      create: genre,
    });
  }
  console.log(`  ✅ ${genres.length} жанров создано`);

  // ─── Создать жанровые чаты ───
  const allGenres = await prisma.genre.findMany();
  for (const genre of allGenres) {
    const existing = await prisma.chatRoom.findUnique({ where: { genreId: genre.id } });
    if (!existing) {
      await prisma.chatRoom.create({
        data: {
          name: `💬 ${genre.name}`,
          type: "GENRE_CHAT",
          genreId: genre.id,
        },
      });
    }
  }
  console.log(`  ✅ Жанровые чаты созданы`);

  // ─── Бейджи ───
  const badges = [
    // Чтение
    { name: "Первая глава", description: "Прочитай свою первую главу", icon: "📖", category: "READING", xpReward: 25, condition: { type: "chapters_read", threshold: 1 } },
    { name: "Книжный червь", description: "Прочитай 50 глав", icon: "🐛", category: "READING", xpReward: 100, condition: { type: "chapters_read", threshold: 50 } },
    { name: "Библиотекарь", description: "Прочитай 200 глав", icon: "📚", category: "READING", xpReward: 300, condition: { type: "chapters_read", threshold: 200 } },
    { name: "Мастер чтения", description: "Прочитай 1000 глав", icon: "👑", category: "READING", xpReward: 1000, condition: { type: "chapters_read", threshold: 1000 } },

    // Социальные
    { name: "Общительный", description: "Оставь 10 комментариев", icon: "💬", category: "SOCIAL", xpReward: 50, condition: { type: "comments", threshold: 10 } },
    { name: "Душа компании", description: "Набери 50 подписчиков", icon: "🌟", category: "SOCIAL", xpReward: 200, condition: { type: "followers", threshold: 50 } },
    { name: "Критик", description: "Оцени 20 манг", icon: "⭐", category: "SOCIAL", xpReward: 75, condition: { type: "ratings", threshold: 20 } },

    // Стрики
    { name: "Неделя подряд", description: "7 дней входа подряд", icon: "🔥", category: "STREAK", xpReward: 50, condition: { type: "streak", threshold: 7 } },
    { name: "Месяц подряд", description: "30 дней входа подряд", icon: "🔥🔥", category: "STREAK", xpReward: 200, condition: { type: "streak", threshold: 30 } },
    { name: "Сотня!", description: "100 дней входа подряд", icon: "💯", category: "STREAK", xpReward: 1000, condition: { type: "streak", threshold: 100 } },

    // Авторские
    { name: "Первая публикация", description: "Опубликуй свою первую мангу", icon: "✏️", category: "CREATOR", xpReward: 100, condition: { type: "mangas_published", threshold: 1 } },
    { name: "Мангака", description: "Опубликуй 10 глав", icon: "🎨", category: "CREATOR", xpReward: 300, condition: { type: "chapters_published", threshold: 10 } },

    // Специальные
    { name: "Первопроходец", description: "Один из первых 100 пользователей", icon: "🏴", category: "SPECIAL", xpReward: 500, condition: { type: "special", threshold: 0 } },
    { name: "VIP", description: "Оформи VIP-подписку", icon: "💎", category: "SPECIAL", xpReward: 100, condition: { type: "vip", threshold: 0 } },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: {},
      create: badge,
    });
  }
  console.log(`  ✅ ${badges.length} бейджей создано`);

  // ─── Тестовый админ ───
  const adminPassword = await bcrypt.hash("admin123456", 12);
  await prisma.user.upsert({
    where: { email: "admin@inkoria.com" },
    update: {},
    create: {
      email: "admin@inkoria.com",
      username: "admin",
      displayName: "Администратор",
      passwordHash: adminPassword,
      role: "ADMIN",
      isVerified: true,
      xp: 9999,
      level: 99,
      coins: 99999,
    },
  });
  console.log("  ✅ Админ создан: admin@inkoria.com / admin123456");

  // ─── Тестовый автор ───
  const authorPassword = await bcrypt.hash("author123456", 12);
  await prisma.user.upsert({
    where: { email: "author@inkoria.com" },
    update: {},
    create: {
      email: "author@inkoria.com",
      username: "mangaka_test",
      displayName: "Тестовый Мангака",
      passwordHash: authorPassword,
      role: "AUTHOR",
      isVerified: true,
      xp: 500,
      level: 5,
      coins: 1000,
    },
  });
  console.log("  ✅ Автор создан: author@inkoria.com / author123456");

  // ─── Тестовый пользователь ───
  const userPassword = await bcrypt.hash("user123456", 12);
  await prisma.user.upsert({
    where: { email: "user@inkoria.com" },
    update: {},
    create: {
      email: "user@inkoria.com",
      username: "reader_test",
      displayName: "Тестовый Читатель",
      passwordHash: userPassword,
      role: "USER",
      xp: 100,
      level: 2,
      coins: 200,
    },
  });
  console.log("  ✅ Юзер создан: user@inkoria.com / user123456\n");

  console.log("🎉 Сидирование завершено!");
}

main()
  .catch((e) => {
    console.error("❌ Ошибка сидирования:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
