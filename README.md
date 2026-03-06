# 🎨 INKORIA — Гибридная манга-платформа нового поколения

Независимый паблишинг манги + социальная читательская сеть + геймификация.

## Стек технологий
- **Frontend**: Next.js 14, Tailwind CSS, shadcn/ui, Zustand, React Query
- **Backend**: Node.js, Express, Prisma, Socket.io, Redis, BullMQ
- **DB**: PostgreSQL 16
- **Storage**: S3/MinIO (медиафайлы)
- **Payments**: Stripe
- **Deploy**: Docker Compose, Nginx

## Быстрый старт

```bash
# 1. Клонировать
git clone https://github.com/your-user/inkoria.git && cd inkoria

# 2. Скопировать переменные окружения
cp infra/.env.example infra/.env

# 3. Запустить всё
docker-compose -f infra/docker-compose.yml up --build

# 4. Применить миграции и сиды
docker exec inkoria-api npx prisma migrate deploy
docker exec inkoria-api npx prisma db seed
```

Платформа: http://localhost:3000  
API: http://localhost:4000  
MinIO Console: http://localhost:9001

## Тестовые пользователи
| Email | Пароль | Роль |
|-------|--------|------|
| admin@inkoria.com | Admin123! | ADMIN |
| author@inkoria.com | Author123! | AUTHOR |
| reader@inkoria.com | Reader123! | USER |

## Документация
- [API Reference](docs/API.md)
- [Деплой](docs/DEPLOY.md)
