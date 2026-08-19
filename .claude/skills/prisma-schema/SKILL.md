---
name: prisma-schema
description: Конвенции модели данных для N5Deal — soft-delete для suspend/remove, статусы, общие поля. Используй при проектировании или изменении prisma/schema.prisma.
---

# Конвенции схемы Prisma для N5Deal

## Soft-delete вместо физического удаления
`Platform Manager` "удаляет" пользователей и активы логически, не физически — история переписок и сделок не должна ломаться внешними ключами.

- У `User` — поле `status` (enum `AccountStatus { ACTIVE SUSPENDED REMOVED }`), а не `deletedAt` булево — это даёт три состояния вместо двух.
- У `Asset` — отдельный `status` (enum `AssetStatus { DRAFT ACTIVE PENDING SOLD ARCHIVED }`), независимый от статуса аккаунта владельца.
- Никогда не используй `onDelete: Cascade` на связях User→Asset/Message — используй soft-delete, чтобы переписки и активы suspended-пользователя оставались видны admin'у.

## Общие поля
Каждая модель — `id` (cuid), `createdAt`, `updatedAt @updatedAt`. Для аудита действий Platform Manager — опционально модель `AuditLog { id, actorId, action, targetType, targetId, createdAt, note }`.

## Роли и профили
- `User { id, email, passwordHash, role: Role, status: AccountStatus, createdAt, updatedAt }` — базовая сущность, роль неизменяема после регистрации.
- `SellerProfile { id, userId (unique), companyName, bio, ... }` — 1:1 с User, только для role=SELLER.
- `BuyerProfile { id, userId (unique), interests: String[] или отдельная таблица Interest, checkSizeMin, checkSizeMax, ... }` — 1:1 с User, только для role=BUYER.

Используй отдельные профили, а не один "User со всеми полями" — держит модель читаемой и позволяет разную валидацию.

## Активы
`Asset { id, sellerId, title, industry, region, askingPrice, revenue, ebitda, description, status: AssetStatus, createdAt, updatedAt }`.
Добавь индекс по `(industry, region, status)` для быстрой фильтрации листинга.

## Сообщения
`Conversation { id, assetId?, buyerId, sellerId, createdAt }` + `Message { id, conversationId, senderId, body, createdAt, readAt? }`.
Уникальность: один Conversation на пару (buyerId, sellerId, assetId) — избегай дублей тредов.

## Enum вместо строк
Все статусные поля — Prisma enum, не свободная строка: это единственный источник истины для валидных значений и упрощает фильтрацию на фронте.

## Именование
snake_case в БД через `@@map`/`@map` не обязателен для прототипа — camelCase в Prisma достаточен, но будь последователен.
