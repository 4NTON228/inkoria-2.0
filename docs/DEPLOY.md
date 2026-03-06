# Inkoria — Инструкция по деплою

## Требования
- Docker 24+ и Docker Compose v2
- Node.js 20+ (для локальной разработки)
- 2 GB RAM минимум (рекомендуется 4 GB)

## Быстрый старт (Docker)

```bash
# 1. Клонировать репозиторий
git clone https://github.com/your-user/inkoria.git
cd inkoria

# 2. Создать .env из примера
cp infra/.env.example infra/.env
# Обязательно изменить: DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET

# 3. Запустить все сервисы
cd infra
docker-compose up --build -d

# 4. Проверить статус
docker-compose ps

# 5. Применить миграции и сиды
docker exec inkoria-api npx prisma migrate deploy
docker exec inkoria-api npx prisma db seed
```

## Переменные окружения

| Переменная | Обязательная | Описание |
|------------|:---:|----------|
| `DB_PASSWORD` | Да | Пароль PostgreSQL |
| `JWT_SECRET` | Да | Секрет access token (32+ символов) |
| `JWT_REFRESH_SECRET` | Да | Секрет refresh token (32+ символов) |
| `MINIO_ROOT_USER` | Да | Логин MinIO |
| `MINIO_ROOT_PASSWORD` | Да | Пароль MinIO |
| `STRIPE_SECRET_KEY` | Нет | Stripe API ключ |
| `STRIPE_WEBHOOK_SECRET` | Нет | Stripe webhook secret |

## Локальная разработка (без Docker)

```bash
# PostgreSQL и Redis должны быть запущены локально

# Backend
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev

# Frontend (в отдельном терминале)
cd frontend
npm install
npm run dev
```

## Порты

| Сервис | Порт |
|--------|------|
| Frontend (Next.js) | 3000 |
| Backend (Express) | 4000 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| MinIO API | 9000 |
| MinIO Console | 9001 |
| Nginx | 80 |

## Production деплой

1. Настройте домен и SSL (Let's Encrypt / Cloudflare)
2. Обновите `nginx.conf` для HTTPS
3. Установите production значения в `.env`
4. Настройте Stripe webhooks на `https://api.your-domain.com/api/payments/webhook`
5. Настройте CDN (Cloudflare) перед MinIO для медиафайлов

## Мониторинг

```bash
# Логи всех сервисов
docker-compose logs -f

# Логи конкретного сервиса
docker-compose logs -f api

# Статус БД
docker exec inkoria-db psql -U inkoria -c "SELECT count(*) FROM \"User\";"
```

## Бэкапы

```bash
# PostgreSQL дамп
docker exec inkoria-db pg_dump -U inkoria inkoria > backup.sql

# Восстановление
docker exec -i inkoria-db psql -U inkoria inkoria < backup.sql
```
