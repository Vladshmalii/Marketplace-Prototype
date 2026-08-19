# N5Deal — Архитектура прототипа

> Статус: **контракт зафиксирован** (architect). Этот документ + `prisma/schema.prisma` —
> единственный источник истины для backend-, frontend- и seed-агентов.
> Любое расхождение реализации с этим документом должно быть согласовано, а не «дорисовано» на месте.
>
> **Ревизия после реализации.** Роли, эндпоинты, enum'ы и модель данных не менялись. Уточнены до уровня
> полей формы ответов (§5.3 `Asset.seller`, §5.4/§5.5 профили, §5.7 админ-роуты), формализован граф
> переходов `Asset.status` (§2.4) и зафиксирован результат проверки инварианта «нет утечки
> `passwordHash`» (§7.10).

---

## 1. Стек и обоснование

| Слой | Решение | Обоснование |
|---|---|---|
| Framework | **Next.js 15, App Router, TypeScript (strict)** | Один процесс на UI и API: route handlers в `app/api/**` живут рядом со страницами, общий слой типов и общий Prisma-клиент. Server Components дают SSR-рендер листинга без отдельного BFF. |
| ORM | **Prisma 6** | Типобезопасный доступ к БД, генерация TS-типов из схемы (frontend получает те же enum'ы, что и БД), декларативные миграции. |
| БД | **SQLite** (`provider = "sqlite"`, `DATABASE_URL="file:./dev.db"`) | Нужна **реальная персистентность** (никакого in-memory/localStorage), но без внешней инфраструктуры: проверяющий делает `npm i && npx prisma migrate dev && npm run db:seed && npm run dev` и получает рабочее приложение. Объём данных прототипа (десятки записей) на порядки ниже потолка SQLite. Prisma изолирует SQL-диалект, поэтому переезд на Postgres — это смена `provider` + пересборка миграций, а не переписывание кода. |
| Auth | **Собственная реализация**: `bcryptjs` (хеш паролей) + `jose` (подпись/верификация JWT HS256) + httpOnly cookie | Нужны кастомные claim'ы `role`/`status` в сессии для RBAC и мгновенная реакция на suspend/remove. Внешние SaaS (Clerk/Auth0) требуют сети и аккаунтов, `next-auth` навязывает свою модель адаптеров и усложняет три роли с soft-delete. Своя реализация — ~120 строк в `lib/auth/**` и полный контроль. |
| Состояние клиента | **Server Components + URL search params** | Фильтры/поиск/пагинация живут в query string (`/assets?industry=SAAS&priceMax=5000000&page=2`): ссылки шарятся, кнопка «назад» работает, состояние не дублируется в клиентском сторе. Client Components — только там, где нужна интерактивность: формы (`useActionState`/fetch), чат, диалоги подтверждения admin-действий. Глобального стора (Redux/Zustand) нет намеренно. |
| Валидация | **zod** на границе API | Одна схема на роут: парсинг body/query → типизированный объект → 400 с деталями. |
| Стили | **Tailwind CSS** + design tokens (скилл `n5deal-style`) | Уже подключён; токены задаются в `tailwind.config.ts`/`globals.css` frontend-агентом. |

### Что осознанно НЕ делаем в прототипе
Загрузка файлов/документов сделки, refresh-токены и ротация сессий, email-верификация и сброс пароля,
платежи и escrow, полнотекстовый поиск (используется `contains` по SQLite), realtime-сокеты для чата
(вместо них — обычный запрос/ревалидация), мультиязычность, rate limiting.

---

## 2. Модель данных

### 2.1 ER-диаграмма

```mermaid
erDiagram
    User ||--o| SellerProfile : "1:1 (role=SELLER)"
    User ||--o| BuyerProfile  : "1:1 (role=BUYER)"
    User ||--o{ Asset : "публикует (sellerId)"
    User ||--o{ Conversation : "как buyer (buyerId)"
    User ||--o{ Conversation : "как seller (sellerId)"
    User ||--o{ Message : "отправляет (senderId)"
    User ||--o{ AuditLog : "actor (PLATFORM_MANAGER)"

    BuyerProfile ||--o{ BuyerIndustryInterest : "интересы по отраслям"
    BuyerProfile ||--o{ BuyerRegionInterest : "интересы по регионам"

    Asset ||--o{ Conversation : "предмет треда (assetId, nullable)"
    Conversation ||--o{ Message : "содержит"

    User {
        string id PK
        string email UK
        string passwordHash
        string name
        Role role "SELLER | BUYER | PLATFORM_MANAGER"
        AccountStatus status "ACTIVE | SUSPENDED | REMOVED"
        datetime createdAt
        datetime updatedAt
    }

    SellerProfile {
        string id PK
        string userId FK,UK
        string companyName
        string contactName
        string headline "nullable"
        string bio "nullable"
        string website "nullable"
        string phone "nullable"
        Region region "nullable"
        Industry primaryIndustry "nullable"
        boolean isVerified
    }

    BuyerProfile {
        string id PK
        string userId FK,UK
        string displayName
        string contactName
        string headline "nullable"
        string bio "nullable"
        string website "nullable"
        string phone "nullable"
        BuyerType buyerType
        int checkSizeMin "целые USD"
        int checkSizeMax "целые USD"
        string currency
        string acquisitionTimeline "nullable"
        boolean isPublic
    }

    BuyerIndustryInterest {
        string id PK
        string buyerProfileId FK
        Industry industry
    }

    BuyerRegionInterest {
        string id PK
        string buyerProfileId FK
        Region region
    }

    Asset {
        string id PK
        string sellerId FK
        string title
        string summary "nullable"
        string description
        AssetType type
        DealType dealType
        Industry industry
        Region region
        string location "nullable"
        string currency
        int askingPrice "целые USD"
        int revenue "nullable"
        int ebitda "nullable, может быть < 0"
        int employeeCount "nullable"
        int foundedYear "nullable"
        AssetStatus status "DRAFT|ACTIVE|PENDING|SOLD|ARCHIVED"
        datetime publishedAt "nullable"
    }

    Conversation {
        string id PK
        string assetId FK "nullable"
        string buyerId FK
        string sellerId FK
        ConversationInitiator initiatedBy
        ConversationStatus status
        datetime lastMessageAt "nullable"
    }

    Message {
        string id PK
        string conversationId FK
        string senderId FK
        string body
        datetime readAt "nullable = непрочитано"
        datetime createdAt
    }

    AuditLog {
        string id PK
        string actorId FK
        AuditAction action
        AuditTargetType targetType
        string targetId "без FK"
        string note "nullable"
        string previousValue "nullable"
        string newValue "nullable"
        datetime createdAt
    }
```

### 2.2 Ключевые решения по схеме

1. **Soft-delete везде.** Platform Manager никогда не делает физический `DELETE`. Пользователь
   «удаляется» через `User.status = REMOVED`, актив — через `Asset.status = ARCHIVED`. Все FK на `User`
   объявлены `onDelete: Restrict`, поэтому случайный каскад невозможен на уровне БД: переписки и активы
   заблокированного пользователя остаются видны админу.
   Исключение — `onDelete: Cascade` только там, где дочерняя запись не имеет самостоятельного смысла:
   `Conversation → Message` и `BuyerProfile → BuyerIndustryInterest/BuyerRegionInterest` (при перезаписи
   набора интересов backend делает `deleteMany` + `createMany`).
2. **Роль неизменяема** после регистрации. Смена роли не предусмотрена ни одним эндпоинтом.
3. **Три статуса вместо boolean `isDeleted`** — `SUSPENDED` (временно, обратимо) и `REMOVED` (терминально)
   ведут себя по-разному в guard'ах (см. §4).
4. **`Asset.sellerId → User.id`, а не `SellerProfile.id`** — проверка владения сводится к одному сравнению
   `asset.sellerId === session.userId`, без лишнего join.
5. **Деньги — `Int` в целых единицах валюты (USD), без центов.** У SQLite нет нативного decimal, а
   Prisma `Decimal` не сериализуется через границу Server → Client Component без ручной конвертации.
   Диапазон Int (~2.1e9) с большим запасом покрывает прототипные цены ($100K…$50M).
   `ebitda` может быть отрицательным; `revenue`/`ebitda` nullable (ранние активы).
6. **Таксономии — enum'ы (`Industry`, `Region`, `AssetType`, `DealType`, `BuyerType`)**, а не строки.
   Prisma генерирует их в TS, поэтому фронтенд строит фильтры из тех же значений, что лежат в БД,
   и «SaaS» не разъедется с «saas».
7. **Интересы покупателя — join-таблицы**, а не массив строк: у SQLite нет типа array, а join даёт точный
   матч `where: { industries: { some: { industry: 'SAAS' } } }` вместо хрупкого `contains` по CSV-строке.
8. **`Conversation.assetId` nullable** — сценарий «Seller нашёл Buyer в каталоге и написал первым» не привязан
   к конкретному активу. Уникальность треда: `@@unique([buyerId, sellerId, assetId])`.
9. **`Conversation.lastMessageAt`** денормализован ради сортировки инбокса одним запросом без агрегата.
10. **Сессий в БД нет** — JWT stateless. Guard на каждом защищённом запросе перечитывает `User` из БД,
    поэтому suspend/remove вступают в силу немедленно, без инвалидации хранилища сессий.

### 2.3 Полный список enum'ов (значения — контракт для frontend и seed)

| Enum | Значения |
|---|---|
| `Role` | `SELLER`, `BUYER`, `PLATFORM_MANAGER` |
| `AccountStatus` | `ACTIVE`, `SUSPENDED`, `REMOVED` |
| `AssetStatus` | `DRAFT`, `ACTIVE`, `PENDING`, `SOLD`, `ARCHIVED` |
| `AssetType` | `OPERATING_BUSINESS`, `STARTUP`, `EQUITY_STAKE`, `REAL_ESTATE`, `DEBT_PORTFOLIO`, `IP_ASSET` |
| `DealType` | `FULL_ACQUISITION`, `MAJORITY_STAKE`, `MINORITY_STAKE`, `ASSET_SALE`, `MERGER` |
| `Industry` | `SAAS`, `ECOMMERCE`, `MANUFACTURING`, `HEALTHCARE`, `REAL_ESTATE`, `FINTECH`, `LOGISTICS`, `EDUCATION`, `ENERGY`, `HOSPITALITY`, `MEDIA`, `AGRICULTURE`, `OTHER` |
| `Region` | `NORTH_AMERICA`, `LATIN_AMERICA`, `EUROPE`, `MIDDLE_EAST`, `AFRICA`, `ASIA`, `OCEANIA` |
| `BuyerType` | `INDIVIDUAL`, `STRATEGIC`, `PE_FUND`, `VENTURE_FUND`, `FAMILY_OFFICE`, `SEARCH_FUND` |
| `ConversationStatus` | `OPEN`, `CLOSED` |
| `ConversationInitiator` | `BUYER`, `SELLER` |
| `AuditAction` | `USER_SUSPENDED`, `USER_REINSTATED`, `USER_REMOVED`, `ASSET_STATUS_CHANGED`, `ASSET_ARCHIVED` |
| `AuditTargetType` | `USER`, `ASSET` |

### 2.4 Жизненный цикл статусов

**Asset.** Основной путь: `DRAFT → ACTIVE` (публикация, проставляется `publishedAt`) → `PENDING`
(переговоры) → `SOLD` (закрыто); `ARCHIVED` — soft-delete/снятие с публикации.
Реальный граф переходов **не линеен**: сделка может вернуться из переговоров в открытую продажу,
а «продано» можно объявить и напрямую из `ACTIVE`. Полный перечень разрешённых переходов
(источник истины — `ASSET_STATUS_TRANSITIONS` в `lib/assets/query.ts`, зеркалится
`nextAssetStatuses()` в `components/lib/enums.ts`, чтобы кнопки UI не давали 409):

| Из статуса | Разрешённые целевые статусы | Комментарий |
|---|---|---|
| `DRAFT` | `ACTIVE`, `ARCHIVED` | Первая публикация или отказ от черновика. |
| `ACTIVE` | `PENDING`, `SOLD`, `ARCHIVED` | Уход в переговоры, прямое закрытие сделки, снятие с публикации. |
| `PENDING` | `ACTIVE`, `SOLD`, `ARCHIVED` | Возврат в открытую продажу (переговоры сорвались), закрытие, снятие. |
| `SOLD` | `ARCHIVED` | Терминальный для продажи: только уборка из выдачи. |
| `ARCHIVED` | `ACTIVE` | Восстановление публикации (`publishedAt` не перезаписывается). |

Правила, общие для всех переходов:

- Таблица проверяется в `PATCH /api/assets/:id` (seller-владелец). Переход, которого в ней нет,
  → **`409 CONFLICT`** с текстом `Недопустимый переход статуса актива: <из> → <в>`.
- Передача `status`, равного текущему, проверку переходов **не** запускает: это не ошибка,
  остальные поля апдейта применяются как обычно. То есть «X → X» разрешён везде.
- `DELETE /api/assets/:id` — не отдельный переход, а сахар для `status = ARCHIVED` (§5.3),
  разрешён из любого статуса.
- `publishedAt` проставляется **только один раз**, при первом входе в `ACTIVE` (§8, риск #6);
  при повторной публикации из `ARCHIVED` исходное значение сохраняется.
- **PLATFORM_MANAGER — исключение из таблицы:** `PATCH /api/admin/assets/:id/status` выставляет
  любой `AssetStatus` независимо от текущего (административный override для снятия/восстановления)
  и пишет `AuditLog`; при попытке выставить текущий статус — no-op `200` без записи в журнал.
  Правило «`publishedAt` один раз» действует и там. Согласовано с §5.3 и §5.7.

**User:** `ACTIVE ⇄ SUSPENDED` (обратимо, PM). `* → REMOVED` — терминально, обратного перехода нет
(API отклоняет попытку восстановить REMOVED со статусом 409).

---

## 3. Соглашения по auth

- **Хеширование:** `bcryptjs`, `saltRounds = 10`. Хелперы `hashPassword`/`verifyPassword` в `lib/auth/password.ts`
  используются и в API, и в `prisma/seed.ts` (seed-агент не дублирует логику).
- **Токен:** JWT **HS256**, подпись через `jose`, секрет — `process.env.AUTH_SECRET`.
- **Payload:**
  ```json
  {
    "sub": "<User.id>",
    "email": "seller@n5deal.dev",
    "role": "SELLER",
    "status": "ACTIVE",
    "iat": 1755500000,
    "exp": 1756104800
  }
  ```
  `role`/`status` в токене — **кэш для быстрых проверок и рендера навигации**, а не источник истины:
  авторитетное значение guard берёт из БД на каждом защищённом запросе.
- **Cookie:** имя **`n5deal_session`**, `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`,
  `secure: process.env.NODE_ENV === 'production'`, `maxAge = 7 дней` (совпадает с `exp` токена).
- **Срок жизни сессии:** 7 дней, без refresh и без скользящего продления. Логаут — перезапись cookie с `maxAge: 0`.
- **Логин:** при неверной паре email/пароль и при `status = REMOVED` возвращается **одинаковый** ответ
  `401 INVALID_CREDENTIALS` (не раскрываем существование аккаунта). `SUSPENDED` **может** залогиниться —
  и увидит read-only режим с баннером.
- **Регистрация:** публично доступны только роли `SELLER` и `BUYER`. Попытка зарегистрировать
  `PLATFORM_MANAGER` → `400 VALIDATION_ERROR`; такие аккаунты создаёт только seed.
  Регистрация атомарно создаёт `User` + соответствующий профиль в одной транзакции.

---

## 4. RBAC (согласовано со скиллом `rbac`)

### 4.1 Guard-хелперы (`lib/auth/guard.ts`, зона backend-агента)

| Хелпер | Поведение |
|---|---|
| `getSession(req)` | Читает cookie, верифицирует JWT, подгружает `User` из БД. Возвращает `null`, если токена нет/он невалиден/пользователь не найден. |
| `requireAuth(req)` | То же, но кидает `401 UNAUTHENTICATED`, если сессии нет. Дополнительно: при `status = REMOVED` → `401` **и очистка cookie** (инвалидация сессии). |
| `requireRole(user, roles[])` | `403 FORBIDDEN`, если `user.role` не входит в список. |
| `requireActive(user)` | `403 ACCOUNT_SUSPENDED` с понятным сообщением, если `status !== ACTIVE`. |
| `requireOwnership(user, ownerId)` | `403 FORBIDDEN`, если `user.id !== ownerId` (кроме `PLATFORM_MANAGER` в admin-роутах). |
| `withGuard(handler, { roles?, requireActiveStatus? })` | Обёртка над route handler'ом; применяется на **каждом** роуте в `app/api/**`, кроме публичных. |

### 4.2 Матрица доступа

Легенда: **P** — публично (без сессии), **O** — только владелец ресурса, **PM** — Platform Manager.
«ACTIVE» означает, что мутация запрещена для `SUSPENDED`.

| Ресурс | Действие | SELLER | BUYER | PLATFORM_MANAGER | Аноним |
|---|---|---|---|---|---|
| Активы (`ACTIVE`/`PENDING`/`SOLD`) | читать список и карточку | да | да | да | **P** |
| Активы `DRAFT`/`ARCHIVED` | читать | **O** | нет | да | нет |
| Актив | создать / изменить / архивировать | **O** + ACTIVE | нет | через `/api/admin/assets/*` | нет |
| Каталог покупателей | читать/фильтровать | да (только `isPublic`) | нет | да (все) | нет |
| Свой BuyerProfile | читать | — | **O** | да | нет |
| Свой BuyerProfile | изменять | — | **O** + ACTIVE | нет | нет |
| Каталог продавцов | читать/фильтровать | нет | да | да (все) | нет |
| Свой SellerProfile | изменять | **O** + ACTIVE | — | нет | нет |
| Conversation/Message | читать | участник | участник | нет (приватность) | нет |
| Conversation/Message | создать/отправить | участник + ACTIVE | участник + ACTIVE | нет | нет |
| `/api/admin/**` | всё | нет | нет | да + ACTIVE | нет |

### 4.3 Правила по статусам

- `ACTIVE` — полный доступ по роли.
- `SUSPENDED` — все `GET` на **собственные** данные и на публичные листинги работают; **любая** мутация
  (`POST/PATCH/DELETE`) отклоняется `403 ACCOUNT_SUSPENDED` с текстом
  «Ваш аккаунт приостановлен. Обратитесь к администратору платформы.».
  Активы suspended-продавца **скрываются из публичного листинга** (см. §5.3), но сам он их видит.
- `REMOVED` — `401` на всех защищённых роутах + удаление cookie. Данные остаются в БД и видны PM.

### 4.4 Проверка владения
Для любой мутации сначала загружается ресурс, затем сверяется `resource.ownerId === session.user.id`.
При чужом ресурсе возвращается **`404 NOT_FOUND`** для приватных сущностей (не раскрываем существование)
и `403 FORBIDDEN` для сущностей, о существовании которых пользователь и так знает (публичный актив).

---

## 5. Контракт API

Все роуты — под `app/api/**`, формат — JSON.

### 5.1 Общие соглашения

- **Успех:** одиночный ресурс — сам объект; список — `{ "items": [...], "total": 42, "page": 1, "pageSize": 12 }`.
- **Ошибка:** `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { "field": ["..."] } } }`.
- **Коды:** `400 VALIDATION_ERROR` · `401 UNAUTHENTICATED` / `INVALID_CREDENTIALS` ·
  `403 FORBIDDEN` / `ACCOUNT_SUSPENDED` · `404 NOT_FOUND` · `409 CONFLICT` (дубль email, недопустимый переход статуса) ·
  `500 INTERNAL_ERROR`.
- **Пагинация:** `?page=1&pageSize=12` (по умолчанию 12, максимум 50).
- **Даты:** ISO-8601 UTC. **Деньги:** целые числа в единицах `currency`.
- В ответах API **никогда** не отдаётся `passwordHash`. Инвариант закреплён константой
  `SAFE_USER_SELECT` (`lib/auth/guard.ts`); фактическая проверка всех `db.user.*` — см. §7.10.

### 5.2 Auth — `app/api/auth/**`

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/api/auth/register` | P | `{ email, password, name, role: SELLER\|BUYER, profile: {...} }` → создаёт `User` + профиль в транзакции, ставит cookie, `201`. `409` при занятом email. |
| POST | `/api/auth/login` | P | `{ email, password }` → ставит cookie, возвращает `{ user }`. `401 INVALID_CREDENTIALS` при неверных данных **и** при `REMOVED`. |
| POST | `/api/auth/logout` | authenticated | Очищает cookie, `204`. |
| GET | `/api/auth/me` | authenticated (в т.ч. SUSPENDED) | `{ user: { id, email, name, role, status }, profile: SellerProfile\|BuyerProfile\|null }`. Используется навигацией и guard'ами страниц. |

### 5.3 Активы — `app/api/assets/**`

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/assets` | **P** | Публичный листинг. Возвращает только активы со `status ∈ {ACTIVE, PENDING, SOLD}` **и** владельцем со `status = ACTIVE`. |
| POST | `/api/assets` | SELLER + ACTIVE | Создание. Если в теле `status = ACTIVE`, проставляется `publishedAt = now()`, иначе создаётся `DRAFT`. |
| GET | `/api/assets/mine` | SELLER (в т.ч. SUSPENDED) | Все свои активы, включая `DRAFT`/`ARCHIVED`; фильтр `?status=`. |
| GET | `/api/assets/:id` | **P** для публичных статусов; `DRAFT`/`ARCHIVED` — только владелец и PM | Карточка актива + краткая инфа о продавце (`companyName`, `isVerified`, `region`). |
| PATCH | `/api/assets/:id` | SELLER-владелец + ACTIVE | Частичное обновление любых полей, включая `status` (переходы из §2.4). |
| DELETE | `/api/assets/:id` | SELLER-владелец + ACTIVE | **Soft-delete:** ставит `status = ARCHIVED`, возвращает обновлённый объект. Физического удаления нет. |

**Query-параметры `GET /api/assets`** (все опциональны, комбинируются через AND):

| Параметр | Тип | Описание |
|---|---|---|
| `q` | string | Подстрока по `title` / `summary` / `description` (`contains`). |
| `industry` | `Industry`, можно повторять | `?industry=SAAS&industry=FINTECH` → OR внутри параметра. |
| `region` | `Region`, можно повторять | Аналогично. |
| `type` | `AssetType` | Тип актива. |
| `dealType` | `DealType` | Структура сделки. |
| `priceMin`, `priceMax` | int | Диапазон `askingPrice`. |
| `revenueMin`, `ebitdaMin` | int | Нижние границы. |
| `status` | `AssetStatus` | Только для владельца/PM; аноним игнорирует (всегда публичный набор). |
| `sellerId` | string | Активы конкретного продавца. |
| `sort` | `newest` \| `price_asc` \| `price_desc` \| `revenue_desc` | По умолчанию `newest` (`publishedAt`, затем `createdAt` desc). |
| `page`, `pageSize` | int | Пагинация. |

**Форма `Asset` в ответах (уточнено по реализации).** Ответы `/api/assets/**` и `/api/admin/assets/**`
отдают поля модели `Asset` как есть (см. §2.1); в листингах и публичных карточках к ним добавляется
**плоский** объект `seller` (перечень роутов — сразу под примером):

```jsonc
// GET /api/assets → items[i]; GET /api/assets/:id → корневой объект
{
  "id": "…", "sellerId": "…", "title": "…", "summary": null, "description": "…",
  "type": "OPERATING_BUSINESS", "dealType": "FULL_ACQUISITION",
  "industry": "SAAS", "region": "EUROPE", "location": null,
  "currency": "USD", "askingPrice": 4200000, "revenue": 1800000, "ebitda": 520000,
  "employeeCount": 24, "foundedYear": 2017,
  "status": "ACTIVE", "publishedAt": "2026-05-01T10:00:00.000Z",
  "createdAt": "…", "updatedAt": "…",
  "seller": {                    // плоско, НЕ { sellerProfile: { … } }
    "id": "<User.id>",
    "userId": "<User.id>",       // дубль id: фронтенд линкует на /sellers/:userId
    "companyName": "Northbridge SaaS",
    "isVerified": true,
    "region": "EUROPE"
  }
}
```

`seller` собирается хелпером `toAssetDto()` (`lib/assets/query.ts`), который сплющивает Prisma-payload
`seller.sellerProfile` в контракт `SellerSummary` из `components/lib/types.ts`. `companyName`/`region`
могут быть `null`, `isVerified` дефолтится в `false`, если профиль продавца почему-то отсутствует.

Вложенный `seller` есть только там, где актив показывается «чужому»: `GET /api/assets`,
`GET /api/assets/:id`, `GET /api/admin/assets` и `assets[]` внутри `GET /api/sellers/:id`.
Собственные/мутирующие ответы отдают «сырой» `Asset` **без** `seller`, потому что вызывающая сторона
и есть продавец: `POST /api/assets`, `PATCH /api/assets/:id`, `DELETE /api/assets/:id`,
`GET /api/assets/mine`, `PATCH /api/admin/assets/:id/status`. Поэтому во фронтенд-контракте
`Asset.seller` — опциональное поле (`SellerSummary | null | undefined`).

### 5.4 Профили продавцов — `app/api/sellers/**`

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/sellers` | BUYER, PM | Каталог продавцов. Фильтры: `q`, `industry`, `region`, `isVerified`, `page`, `pageSize`. Для BUYER — только продавцы со `status = ACTIVE`; PM видит всех и может фильтровать `?accountStatus=`. |
| GET | `/api/sellers/me` | SELLER (в т.ч. SUSPENDED) | Свой профиль + счётчики активов по статусам. |
| PATCH | `/api/sellers/me` | SELLER + ACTIVE | Обновление своего профиля. `isVerified` менять нельзя (только PM). |
| GET | `/api/sellers/:id` | BUYER, PM, сам владелец | Публичная карточка продавца (`:id` = `User.id`) + его активы в публичных статусах. |

**Форма ответа (уточнено по реализации).** Все четыре роута отдают **плоский объект `SellerProfile`,
расширенный `userId`** — обёртки `{ user, profile }` здесь нет (она есть только у `GET /api/auth/me`
и `GET /api/admin/users/:id`). Фронтенд типизирует ответ как `SellerProfile` из
`components/lib/types.ts`, где `userId` — обязательное поле и служит ключом для ссылок
`/sellers/:userId` и для создания треда (`counterpartyId`).

```jsonc
// база, общая для всех роутов §5.4
{
  "id": "<SellerProfile.id>",
  "userId": "<User.id>",          // ключ для /sellers/:id и counterpartyId
  "companyName": "Northbridge SaaS",
  "contactName": "Anna Weber",
  "headline": null, "bio": null, "website": null, "phone": null,
  "region": "EUROPE", "primaryIndustry": "SAAS",
  "isVerified": true,
  "createdAt": "…", "updatedAt": "…"
}
```

Надстройки над базой по роутам:

| Роут | Дополнительные поля |
|---|---|
| `GET /api/sellers/me` | `assetCounts: Record<AssetStatus, number>` — все пять ключей (`DRAFT`/`ACTIVE`/`PENDING`/`SOLD`/`ARCHIVED`) присутствуют всегда, отсутствующие статусы = `0`. |
| `PATCH /api/sellers/me` | Ничего: возвращается обновлённый плоский профиль без `assetCounts`. |
| `GET /api/sellers` | `{ items, total, page, pageSize }` (§5.1); каждый `item` — базовый профиль + `accountStatus: AccountStatus` (взят из `User.status`, нужен PM-каталогу для бейджа). |
| `GET /api/sellers/:id` | `accountStatus: AccountStatus` + `assets: Asset[]` — активы в публичных статусах, каждый в форме DTO из §5.3 (с плоским `seller`). |

`isVerified` присутствует в ответе, но **не принимается** в `PATCH`: в `sellerProfileUpdateSchema`
такого поля нет, поэтому запрос с ним падает в `400 VALIDATION_ERROR` до хендлера.

### 5.5 Профили покупателей — `app/api/buyers/**`

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/buyers` | SELLER, PM | Каталог покупателей. Для SELLER — только `isPublic = true` и `User.status = ACTIVE`. Фильтры: `q`, `industry` (мульти), `region` (мульти), `buyerType`, `checkSizeMin`, `checkSizeMax`, `page`, `pageSize`. |
| GET | `/api/buyers/me` | BUYER (в т.ч. SUSPENDED) | Свой профиль с массивами `industries`/`regions`. |
| PATCH | `/api/buyers/me` | BUYER + ACTIVE | Обновление профиля. `industries`/`regions` передаются **целыми массивами** enum-значений и полностью заменяют текущий набор. |
| GET | `/api/buyers/:id` | SELLER, PM, сам владелец | Карточка покупателя (`:id` = `User.id`). |

**Семантика фильтра по чеку:** `checkSizeMin`/`checkSizeMax` в query задают диапазон цены сделки, и в выдачу
попадают покупатели с **пересекающимся** интервалом: `profile.checkSizeMax >= query.checkSizeMin AND
profile.checkSizeMin <= query.checkSizeMax`.

**Форма ответа (уточнено по реализации).** Симметрично §5.4: все четыре роута отдают **плоский объект
`BuyerProfile`, расширенный `userId`**, а не `{ user, profile }`.

```jsonc
{
  "id": "<BuyerProfile.id>",
  "userId": "<User.id>",
  "displayName": "Meridian Capital",
  "contactName": "David Cho",
  "headline": null, "bio": null, "website": null, "phone": null,
  "buyerType": "PE_FUND",
  "checkSizeMin": 1000000, "checkSizeMax": 15000000, "currency": "USD",
  "acquisitionTimeline": "3-6 месяцев",
  "isPublic": true,
  "createdAt": "…", "updatedAt": "…",
  "industries": [{ "id": "…", "buyerProfileId": "…", "industry": "SAAS" }],
  "regions":    [{ "id": "…", "buyerProfileId": "…", "region": "EUROPE" }]
}
```

- `industries`/`regions` в **ответах** — это join-строки (`{ id, buyerProfileId, industry|region }`),
  потому что Prisma отдаёт `include: { industries: true, regions: true }` как есть.
  В **запросе** `PATCH` те же поля передаются как плоские массивы enum-значений
  (`"industries": ["SAAS", "FINTECH"]`) и полностью заменяют текущий набор.
  Асимметрия сознательная: фронтенд нормализует обе формы хелпером
  `normalizeEnumArray()` из `components/lib/types.ts`, поэтому переписывать сериализацию
  ради косметики не стали.
- `GET /api/buyers` → `{ items, total, page, pageSize }`, каждый `item` — профиль выше + `accountStatus`.
- `GET /api/buyers/:id` → профиль + `accountStatus`.
- `GET/PATCH /api/buyers/me` → профиль без `accountStatus` (статус своего аккаунта клиент и так знает
  из `GET /api/auth/me`).
- Дополнительная валидация `PATCH`: `checkSizeMin > checkSizeMax` (с учётом уже сохранённых значений
  при частичном апдейте) → `400 VALIDATION_ERROR`.

### 5.6 Переписка — `app/api/conversations/**`

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/conversations` | SELLER, BUYER (в т.ч. SUSPENDED) | Инбокс: свои треды, отсортированы по `lastMessageAt desc`, с превью последнего сообщения, контрагентом, активом и `unreadCount`. |
| POST | `/api/conversations` | SELLER, BUYER + ACTIVE | `{ counterpartyId, assetId?, message? }`. **Идемпотентно**: если тред на пару + актив уже есть — возвращает существующий (`200`), иначе создаёт (`201`). Роль инициатора пишется в `initiatedBy`. |
| GET | `/api/conversations/:id` | только участники | Метаданные треда + контрагент + актив. |
| GET | `/api/conversations/:id/messages` | только участники | Сообщения по возрастанию `createdAt`, `?page`/`?pageSize`. |
| POST | `/api/conversations/:id/messages` | участник + ACTIVE | `{ body }` → создаёт сообщение и обновляет `Conversation.lastMessageAt` в одной транзакции. |
| POST | `/api/conversations/:id/read` | участник + ACTIVE | Ставит `readAt = now()` всем непрочитанным сообщениям **контрагента** в треде. |

Правила создания треда: участники всегда «ровно один BUYER и ровно один SELLER» (пара buyer↔seller;
buyer↔buyer и seller↔seller запрещены → `400`). Если передан `assetId`, `Asset.sellerId` обязан совпадать
с `sellerId` треда (→ `400`). Писать заблокированному/удалённому контрагенту нельзя (→ `403`/`404`).

### 5.7 Администрирование — `app/api/admin/**` (всё: PLATFORM_MANAGER + ACTIVE)

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/admin/users` | Все пользователи. Фильтры: `q` (email/name), `role`, `status`, `page`, `pageSize`. |
| GET | `/api/admin/users/:id` | Карточка пользователя: профиль, счётчики активов и тредов, последние `AuditLog`. |
| PATCH | `/api/admin/users/:id/status` | `{ status: ACTIVE\|SUSPENDED\|REMOVED, note? }` — единая точка для suspend / reinstate / remove. Пишет `AuditLog` (`USER_SUSPENDED` / `USER_REINSTATED` / `USER_REMOVED`) с `previousValue`/`newValue`. Запрещено: менять статус себе и любому `PLATFORM_MANAGER` (`403`), выводить пользователя из `REMOVED` (`409`). |
| GET | `/api/admin/assets` | Все активы во всех статусах + данные продавца. Фильтры как в `/api/assets`, плюс `status` и `sellerId` без ограничений. |
| PATCH | `/api/admin/assets/:id/status` | `{ status: AssetStatus, note? }` — снять с публикации / восстановить. Пишет `AuditLog` (`ASSET_ARCHIVED` при переходе в `ARCHIVED`, иначе `ASSET_STATUS_CHANGED`). |
| GET | `/api/admin/audit-logs` | Журнал модерации. Фильтры: `targetType`, `targetId`, `actorId`, `page`, `pageSize`. Сортировка `createdAt desc`. |
| GET | `/api/admin/stats` | Счётчики для дашборда: пользователи по ролям/статусам, активы по статусам, число тредов/сообщений. |

**Формы ответов (уточнено по реализации).**

`GET /api/admin/users/:id` — единственный админ-роут с **обёрткой**, а не плоским объектом:

```jsonc
{
  "user": {                       // SAFE_USER_SELECT + временные метки, без passwordHash
    "id": "…", "email": "…", "name": "…",
    "role": "SELLER", "status": "SUSPENDED",
    "createdAt": "…", "updatedAt": "…"
  },
  "profile": { /* SellerProfile | BuyerProfile (с industries/regions) | null для PM */ },
  "counts": {
    "assets": 7,                  // Asset.count({ sellerId })
    "conversations": 4            // треды, где пользователь buyer, ПЛЮС где seller (одно суммарное число)
  },
  "auditLogs": [                  // targetType=USER, targetId=:id, createdAt desc, take: 20
    {
      "id": "…", "actorId": "…",
      "actor": { "id": "…", "name": "…", "email": "…" },
      "action": "USER_SUSPENDED", "targetType": "USER", "targetId": "…",
      "note": "Жалобы покупателей", "previousValue": "ACTIVE", "newValue": "SUSPENDED",
      "createdAt": "…"
    }
  ]
}
```

Важно про `counts`: это **две** метрики, а не разбивка по статусам. `counts.assets` — все активы
пользователя в любых статусах (включая `DRAFT`/`ARCHIVED`); `counts.conversations` — сумма тредов,
где он выступает покупателем **и** где продавцом, одним числом (роль в треде не различается).
Разбивку активов по статусам админ-карточка не показывает — она есть только в `GET /api/sellers/me`.

Остальные админ-роуты отдают плоские формы:

| Роут | Форма |
|---|---|
| `GET /api/admin/users` | `{ items, total, page, pageSize }`; `item` = `{ id, email, name, role, status, createdAt, updatedAt }` (без профиля и без `passwordHash`). |
| `PATCH /api/admin/users/:id/status` | Обновлённый `User` в форме `SAFE_USER_SELECT` (`{ id, email, name, role, status }`). |
| `GET /api/admin/assets` | `{ items, … }`; `item` — DTO актива из §5.3 (с плоским `seller`), во всех статусах. |
| `PATCH /api/admin/assets/:id/status` | Обновлённый `Asset` без `seller`. |
| `GET /api/admin/audit-logs` | `{ items, … }`; `item` — `AuditLog` + вложенный `actor: { id, name, email }`. |
| `GET /api/admin/stats` | `{ usersByRole, usersByStatus, assetsByStatus, conversations, messages }`: первые три — словари `enum → число`, остальные два — плоские числа. Словари построены на `groupBy` и содержат **только непустые** группы, поэтому ключи с нулём отсутствуют; дашборд рендерит их рекурсивным обходом (`components/admin/StatsGrid.tsx`), так что отсутствующая группа просто не выводится. |

---

## 6. Структура проекта (ориентир для backend/frontend)

```
app/
  (public)/            листинг активов, карточка актива, логин/регистрация
  (app)/               кабинеты по ролям: seller/, buyer/, admin/, messages/
  api/
    auth/{register,login,logout,me}/route.ts
    assets/route.ts · assets/[id]/route.ts · assets/mine/route.ts
    sellers/route.ts · sellers/me/route.ts · sellers/[id]/route.ts
    buyers/route.ts  · buyers/me/route.ts  · buyers/[id]/route.ts
    conversations/route.ts · conversations/[id]/route.ts
      conversations/[id]/messages/route.ts · conversations/[id]/read/route.ts
    admin/users/route.ts · admin/users/[id]/route.ts · admin/users/[id]/status/route.ts
    admin/assets/route.ts · admin/assets/[id]/status/route.ts
    admin/audit-logs/route.ts · admin/stats/route.ts
components/            UI (frontend)
lib/
  db.ts                singleton PrismaClient
  auth/{password,jwt,session,guard}.ts
  validation/*.ts      zod-схемы запросов
  api/response.ts      ok()/fail() и коды ошибок
prisma/
  schema.prisma        (architect)
  seed.ts              (seed-агент)
docs/architecture.md   (architect)
```

---

## 7. Ключевые допущения

1. **Одна валюта.** Поле `currency` есть в схеме, но в прототипе везде `USD`; конвертации нет,
   диапазонные фильтры сравнивают числа напрямую.
2. **Один профиль на пользователя.** Аккаунт не может быть одновременно и продавцом, и покупателем;
   у `PLATFORM_MANAGER` профиля нет вовсе.
3. **PM не читает переписки.** Тред виден только двум участникам — так честнее для демо конфиденциальности
   M&A. Админ видит факт наличия тредов (счётчики), но не тела сообщений.
4. **NDA / документы сделки не моделируются**, вся информация в карточке актива считается публичной.
5. **Верификация продавца (`isVerified`) — ручной флаг** без workflow; в прототипе выставляется seed'ом.
6. **Поиск — `contains` по SQLite**, чувствительность к регистру ограничена (Prisma `mode: 'insensitive'`
   на SQLite не поддерживается). Backend нормализует поисковый запрос и данные к нижнему регистру
   на уровне сравнения там, где это критично, либо принимает регистрозависимость как ограничение прототипа.
7. **Уведомлений и realtime нет** — новые сообщения появляются при перезагрузке/ревалидации страницы.
8. **`AUTH_SECRET` из `.env`** — dev-значение, для продакшена подлежит замене; приложение падает на старте,
   если переменная не задана.
9. **Часовой пояс** — всё в UTC, форматирование на клиенте.
10. **Запрет на утечку `passwordHash` — проверен, а не только задекларирован.** Правило из §5.1
    («в ответах API никогда не отдаётся `passwordHash`») закреплено константой
    `SAFE_USER_SELECT` в `lib/auth/guard.ts`. В ходе реализации backend-агент **нашёл и устранил**
    единственное фактическое нарушение: `PATCH /api/admin/users/:id/status` возвращал результат
    `db.user.findUnique`/`db.user.update` целиком, вместе с хешем пароля, — оба вызова переведены
    на `select: SAFE_USER_SELECT`. После фикса **все** обращения `db.user.*` / `tx.user.*`
    в `app/api/**` и `lib/**` были перепроверены поштучно; они распадаются на три безопасные группы:
    - используют `SAFE_USER_SELECT` — `getSession()` в `lib/auth/guard.ts`,
      `PATCH /api/admin/users/:id/status`;
    - задают явный `select`/`include` без `passwordHash` — `GET /api/admin/users`,
      `GET /api/admin/users/:id`, `GET /api/sellers/:id`, `GET /api/buyers/:id`,
      `CONVERSATION_PARTY_SELECT` в `lib/conversations/helpers.ts`, а также `db.user.groupBy`
      в `GET /api/admin/stats` (агрегат, полей строки не возвращает);
    - читают полную строку **только для внутренней проверки** и наружу её не отдают, собирая
      ответ вручную из `{ id, email, name, role, status }` — `POST /api/auth/login`
      (`passwordHash` нужен для `verifyPassword`), `POST /api/auth/register`,
      `POST /api/conversations` (валидация роли/статуса контрагента).

    Инвариант следует перепроверять при добавлении любого нового `db.user.*` в роут:
    дефолтный Prisma-payload включает `passwordHash`, поэтому «забыл `select`» = утечка.

---

## 8. Риски и открытые вопросы для backend-агента

| # | Вопрос / риск | Рекомендация архитектора |
|---|---|---|
| 1 | `@@unique([buyerId, sellerId, assetId])` **не** ловит дубли при `assetId = NULL` (SQLite считает NULL-ы различными). | Для тредов без актива перед созданием делать `findFirst({ buyerId, sellerId, assetId: null })`. Не полагаться только на БД-констрейнт. |
| 2 | Активы `SUSPENDED`/`REMOVED` продавца должны исчезать из публичного листинга. | Добавлять `seller: { status: 'ACTIVE' }` в `where` **каждого** публичного запроса активов; вынести в общий хелпер `publicAssetWhere()`, чтобы не забыть. |
| 3 | `mode: 'insensitive'` не поддерживается SQLite-коннектором. | Либо принять регистрозависимый `contains`, либо хранить/сравнивать нормализованные (lowercase) значения. Решение за backend, но оно должно быть единым для assets/buyers/sellers. |
| 4 | Prisma не поддерживает `createMany` c `skipDuplicates` на SQLite. | Для интересов покупателя использовать транзакцию `deleteMany` + последовательные `create`, либо `createMany` без флага после явного `deleteMany`. |
| 5 | Тело сообщения не ограничено на уровне БД. | Ограничить в zod: `body` 1…4000 символов; `title` ≤ 160; `description` ≤ 10000. |
| 6 | Смена `Asset.status` в `ACTIVE` должна проставлять `publishedAt`, но только один раз. | `publishedAt ??= now()` при первом переходе; при повторной публикации из `ARCHIVED` значение сохраняется. |
| 7 | PM может случайно заблокировать сам себя / другого PM. | Явно запретить в `PATCH /api/admin/users/:id/status` (`403`). |
| 8 | Инвалидация сессии для `REMOVED`. | В `requireAuth` при `status = REMOVED` возвращать `401` **и** удалять cookie в ответе, иначе клиент будет циклиться. |
| 9 | Кто может писать первым. | Разрешено обеим сторонам (`initiatedBy` фиксирует инициатора). Если сузим до «только buyer инициирует» — потребуется правка контракта. |
| 10 | Пересборка миграций при смене enum-значений. | Любое изменение таксономий (`Industry`, `Region`, …) — через architect: они зашиты в UI-фильтры и seed. |
