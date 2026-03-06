# Inkoria API Reference

Base URL: `http://localhost:4000/api`

## Аутентификация

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| POST | `/auth/register` | Регистрация | - |
| POST | `/auth/login` | Вход | - |
| POST | `/auth/refresh` | Обновить access token | Cookie |
| POST | `/auth/logout` | Выход | Bearer |
| GET | `/auth/me` | Текущий пользователь | Bearer |

### POST /auth/register
```json
{
  "email": "user@example.com",
  "username": "username",
  "password": "Password123",
  "displayName": "Display Name"
}
```
Response: `{ user, accessToken }` + httpOnly cookie с refreshToken

### POST /auth/login
```json
{ "email": "user@example.com", "password": "Password123" }
```

---

## Манга

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| GET | `/manga` | Список (пагинация, фильтры) | - |
| GET | `/manga/trending` | Трендовая манга | - |
| GET | `/manga/recommendations` | Рекомендации | Bearer |
| GET | `/manga/:slug` | Детали манги | - |
| POST | `/manga` | Создать (multipart) | AUTHOR |
| PUT | `/manga/:id` | Обновить | AUTHOR |
| DELETE | `/manga/:id` | Удалить | AUTHOR/ADMIN |
| POST | `/manga/:id/rate` | Оценить (1-10) | Bearer |

Query параметры для GET /manga:
- `page`, `limit` — пагинация
- `genre` — slug жанра
- `status` — ONGOING/COMPLETED/HIATUS/DROPPED
- `search` — поиск по названию
- `sort` — createdAt/rating/views

---

## Главы

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| GET | `/chapters/:id` | Получить главу | -/Bearer |
| POST | `/chapters` | Загрузить (multipart) | AUTHOR |
| PUT | `/chapters/:id` | Обновить | AUTHOR |
| DELETE | `/chapters/:id` | Удалить | AUTHOR/ADMIN |
| POST | `/chapters/:id/read` | Отметить прочитанной (+XP) | Bearer |

---

## Чат (REST)

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| GET | `/chat/rooms` | Список комнат | Bearer |
| GET | `/chat/rooms/:id/messages` | История сообщений | Bearer |
| POST | `/chat/private` | Создать приватный чат | Bearer |
| DELETE | `/chat/messages/:id` | Удалить сообщение | Bearer/MOD |

## Чат (Socket.io Events)

### Client → Server
- `join_room` `{ roomId }` — войти в комнату
- `leave_room` `{ roomId }` — покинуть
- `send_message` `{ roomId, content, replyToId? }` — отправить
- `typing_start` `{ roomId }` — начал печатать
- `typing_stop` `{ roomId }` — прекратил
- `heartbeat` — подтверждение онлайна

### Server → Client
- `message_history` `Message[]` — история при входе
- `new_message` `Message` — новое сообщение
- `online_users` `{ roomId, users[] }` — список онлайн
- `user_online` `{ userId, roomId }` — пользователь вошёл
- `user_offline` `{ userId, roomId }` — пользователь вышел
- `user_typing` `{ userId, roomId }` — печатает
- `notification` `Notification` — уведомление

---

## Пользователи и геймификация

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| GET | `/user/profile/:username` | Публичный профиль | - |
| PUT | `/user/profile` | Обновить профиль | Bearer |
| GET | `/user/leaderboard` | Топ-50 по XP | - |
| GET | `/user/achievements` | Все достижения | - |
| GET | `/user/my-achievements` | Мои достижения | Bearer |
| POST | `/user/daily-reward` | Ежедневная награда | Bearer |
| GET | `/user/notifications` | Уведомления | Bearer |
| PUT | `/user/notifications/:id/read` | Прочитать | Bearer |
| PUT | `/user/notifications/read-all` | Прочитать все | Bearer |
| POST | `/user/subscribe/:mangaId` | Подписаться на мангу | Bearer |
| DELETE | `/user/subscribe/:mangaId` | Отписаться | Bearer |

---

## Платежи

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| POST | `/payments/subscribe` | Оформить подписку | Bearer |
| POST | `/payments/vip` | Купить VIP | Bearer |
| POST | `/payments/donate/:authorId` | Донат автору | Bearer |
| POST | `/payments/webhook` | Stripe webhook | - |

### POST /payments/donate/:authorId
```json
{ "amount": 5, "message": "Крутая манга!" }
```

---

## XP система

| Действие | XP |
|----------|----|
| Регистрация | +50 |
| Чтение главы | +10 |
| Ежедневный вход | +25 |
| Бонус стрика (7 дней) | +50 |
| Сообщение в чате (1/день) | +5 |
| Донат | +30 |
| Подписка | +200 |

Формула уровня: `level = floor(sqrt(xp / 100)) + 1`
