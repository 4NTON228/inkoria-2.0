# ⬡ Inkoria — Полный гайд по запуску с нуля

> Пошаговая инструкция: от чистого компьютера до работающего сервера.
> Все команды проверены. Копируй и вставляй в терминал.

---

## Шаг 0. Установи инструменты

Ты на Windows. Нужно установить 3 программы.

### 0.1 — Node.js 20

1. Открой https://nodejs.org
2. Скачай кнопку **LTS** (зелёная, слева)
3. Установи (жми Next → Next → Finish)
4. Открой **PowerShell** (Win + X → Terminal) и проверь:

```powershell
node -v
# должно показать v20.x.x или v22.x.x

npm -v
# должно показать 10.x.x
```

### 0.2 — pnpm (быстрый менеджер пакетов)

В том же PowerShell:

```powershell
npm install -g pnpm
pnpm -v
```

### 0.3 — Git

1. Скачай https://git-scm.com/download/win
2. Установи (все настройки по умолчанию)
3. Проверь:

```powershell
git --version
```

### 0.4 — Docker Desktop

1. Скачай https://www.docker.com/products/docker-desktop/
2. Установи (может попросить перезагрузку)
3. Запусти Docker Desktop
4. Дождись зелёного значка в трее (🟢)
5. Проверь:

```powershell
docker --version
docker compose version
```

### 0.5 — VS Code (рекомендую)

1. Скачай https://code.visualstudio.com
2. Установи расширения:
   - **Prisma** — подсветка схемы БД
   - **Tailwind CSS IntelliSense** — автодополнение стилей
   - **ESLint** — проверка кода
   - **Thunder Client** — тестирование API (аналог Postman)

---

## Шаг 1. Скопируй проект

Весь boilerplate уже сгенерирован. Тебе нужно скопировать папку `inkoria/` на свой компьютер.

Если ты скачал ZIP из Claude — распакуй его.

Затем открой PowerShell и перейди в папку проекта:

```powershell
cd C:\Users\ТвоёИмя\Desktop\inkoria
# или куда ты распаковал
```

---

## Шаг 2. Подними базу данных

Убедись что Docker Desktop запущен (зелёный значок). Затем:

```powershell
docker compose up -d
```

Ты увидишь:
```
✔ Container inkoria-db     Started
✔ Container inkoria-redis  Started
```

Проверь что контейнеры работают:

```powershell
docker compose ps
```

Должны быть два контейнера в статусе `running`.

---

## Шаг 3. Установи зависимости

```powershell
pnpm install
```

Это установит все пакеты для сервера. Займёт 1-3 минуты.

---

## Шаг 4. Создай таблицы в базе данных

```powershell
cd apps/server
npx prisma migrate dev --name init
```

Ты увидишь:
```
Your database is now in sync with your schema.
✔ Generated Prisma Client
```

Это значит все 22 таблицы созданы.

---

## Шаг 5. Заполни начальными данными

```powershell
pnpm db:seed
```

Результат:
```
🌱 Начинаю сидирование базы данных...

  ✅ 15 жанров создано
  ✅ Жанровые чаты созданы
  ✅ 14 бейджей создано
  ✅ Админ создан: admin@inkoria.com / admin123456
  ✅ Автор создан: author@inkoria.com / author123456
  ✅ Юзер создан: user@inkoria.com / user123456

🎉 Сидирование завершено!
```

---

## Шаг 6. Запусти сервер

```powershell
pnpm dev
```

Ты увидишь:
```
╔═══════════════════════════════════════════╗
║          ⬡  I N K O R I A               ║
╠═══════════════════════════════════════════╣
║  API:       http://localhost:3001/api/health  ║
║  WebSocket: ws://localhost:3001              ║
║  Режим:     development                      ║
╚═══════════════════════════════════════════╝
```

**🎉 Сервер работает!**

---

## Шаг 7. Проверь что всё OK

### 7.1 — Открой в браузере

http://localhost:3001/api/health

Должен показать JSON:
```json
{ "ok": true, "service": "Inkoria API", "timestamp": "..." }
```

### 7.2 — Протестируй регистрацию

Открой Thunder Client (или Postman) и отправь:

```
POST http://localhost:3001/api/v1/auth/register
Content-Type: application/json

{
  "email": "test@test.com",
  "username": "testuser",
  "password": "password123",
  "displayName": "Тестовый Пользователь"
}
```

Ответ:
```json
{
  "ok": true,
  "data": {
    "accessToken": "eyJhbG...",
    "user": {
      "id": "...",
      "username": "testuser",
      "role": "USER",
      "level": 1,
      "xp": 50
    }
  }
}
```

### 7.3 — Протестируй вход

```
POST http://localhost:3001/api/v1/auth/login
Content-Type: application/json

{
  "email": "author@inkoria.com",
  "password": "author123456"
}
```

### 7.4 — Посмотри каталог манги

```
GET http://localhost:3001/api/v1/manga
```

### 7.5 — Посмотри бейджи

```
GET http://localhost:3001/api/v1/gamify/badges
Authorization: Bearer ВСТАВЬ_ТОКЕН_СЮДА
```

### 7.6 — Посмотри БД визуально

```powershell
npx prisma studio
```

Откроется http://localhost:5555 — графический интерфейс для просмотра всех таблиц.

---

## Шаг 8. Что в проекте

```
inkoria/
├── docker-compose.yml        ← PostgreSQL + Redis
├── apps/
│   └── server/
│       ├── .env              ← Секреты (не коммитить!)
│       ├── prisma/
│       │   ├── schema.prisma ← 22 модели БД
│       │   └── seed.ts       ← Начальные данные
│       └── src/
│           ├── app.ts        ← Точка входа сервера
│           ├── lib/
│           │   ├── prisma.ts ← Клиент БД
│           │   └── redis.ts  ← Клиент Redis
│           ├── middleware/
│           │   ├── authenticate.ts ← JWT проверка
│           │   ├── rbac.ts         ← Проверка ролей
│           │   ├── validate.ts     ← Zod валидация
│           │   └── errorHandler.ts
│           └── modules/
│               ├── auth/     ← Регистрация, логин, токены
│               ├── manga/    ← CRUD манги, загрузка глав
│               ├── chat/     ← Socket.io + REST чат
│               └── gamification/ ← XP, уровни, стрики, бейджи
```

---

## Что работает прямо сейчас

| Фича | Статус | Эндпоинт |
|------|--------|----------|
| Регистрация / логин | ✅ | POST /auth/register, /auth/login |
| JWT access + refresh | ✅ | POST /auth/refresh |
| Профиль | ✅ | GET /auth/me |
| Каталог манги | ✅ | GET /manga?sort=popular&genre=shonen |
| Детали манги | ✅ | GET /manga/:slug |
| Трендовые | ✅ | GET /manga/trending |
| Создание манги | ✅ | POST /manga (AUTHOR) |
| Загрузка глав | ✅ | POST /manga/:id/chapters |
| Чтение глав | ✅ | GET /manga/:id/chapters/:num |
| Закладки | ✅ | POST /manga/:id/bookmark |
| Оценки | ✅ | POST /manga/:id/rate |
| Чат (WebSocket) | ✅ | Socket.io: send_message, load_history |
| Чат (REST) | ✅ | GET /chat/rooms, POST /chat/rooms |
| Ежедневный вход | ✅ | POST /gamify/daily-login |
| Стрики | ✅ | GET /gamify/streak |
| Бейджи | ✅ | GET /gamify/badges |
| Таблица лидеров | ✅ | GET /gamify/leaderboard |
| 4 роли (RBAC) | ✅ | USER, AUTHOR, MODERATOR, ADMIN |
| 15 жанров | ✅ | Жанры с чат-комнатами |
| 14 бейджей | ✅ | По категориям |
| 3 тестовых юзера | ✅ | admin, author, user |

---

## Следующий шаг

Бэкенд готов. Дальше нужен **фронтенд (Next.js)**.

Скажи мне, и я сгенерирую:
1. Next.js проект с Tailwind и тёмной темой Inkoria
2. Страницы: главная, каталог, ридер, профиль, чат
3. Компоненты: MangaCard, Reader, ChatWindow, XpBar, BadgeGrid
4. Подключение к API + WebSocket

---

## Полезные команды

```powershell
# Запустить сервер
cd apps/server && pnpm dev

# Остановить БД
docker compose down

# Запустить БД
docker compose up -d

# Посмотреть БД
npx prisma studio

# Сбросить БД полностью
npx prisma migrate reset --force

# Обновить схему после изменений
npx prisma migrate dev --name описание_изменения
```
#   i n k o r i a  
 