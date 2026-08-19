---
name: rbac
description: Паттерн ролевой модели и guard'ов для N5Deal (роли Seller/Buyer/PlatformManager, middleware по префиксам роутов). Используй при реализации auth-проверок в app/api/ или защите страниц по ролям.
---

# RBAC для N5Deal

## Роли
- `SELLER` — публикует активы, ищет/связывается с Buyer.
- `BUYER` — ведёт профиль интересов, ищет/связывается с Seller.
- `PLATFORM_MANAGER` — модерация: видит всех, может suspend/remove.

## Статусы аккаунта
- `ACTIVE` — полный доступ по роли.
- `SUSPENDED` — read-only свои данные, запрет на любые мутации (создание актива, отправка сообщения, редактирование профиля); при попытке — 403 с понятным сообщением.
- `REMOVED` — полный запрет доступа (401/403 на всех защищённых роутах), сессия должна инвалидироваться при следующем запросе.

## Реализация guard'ов
1. Единая функция `requireAuth(req)` — достаёт пользователя из сессии/cookie, кидает 401 если нет сессии.
2. `requireRole(user, [...roles])` — кидает 403 если роль не входит в список.
3. `requireActive(user)` — кидает 403 если `status !== ACTIVE` (кроме отдельных read-only GET, где допустим доступ SUSPENDED к собственным данным — решать точечно).
4. Оборачивай эти три проверки в единый хелпер, например `withGuard(handler, { roles, requireActiveStatus })` в `lib/auth/guard.ts`, и используй его на каждом route handler в `app/api/**`.

## Разграничение по префиксам роутов
- `app/api/assets/**` — GET публичный (список/детали), POST/PATCH/DELETE только `SELLER` (владелец актива) + ACTIVE.
- `app/api/buyers/**` — GET (поиск/список) доступен `SELLER` и `PLATFORM_MANAGER`; PATCH своего профиля — только сам `BUYER`.
- `app/api/sellers/**` — симметрично: GET доступен `BUYER` и `PLATFORM_MANAGER`; PATCH — только сам `SELLER`.
- `app/api/messages/**` и `app/api/conversations/**` — доступ только участникам переписки (проверка по userId в составе Conversation).
- `app/api/admin/**` — только `PLATFORM_MANAGER` + ACTIVE.

## Проверка владения (ownership)
Для мутаций всегда сверяй `resource.ownerId === session.user.id`, кроме действий `PLATFORM_MANAGER`, у которого есть право на любые записи в рамках admin-эндпоинтов.

## На клиенте
Не полагайся на скрытие UI-элементов как единственную защиту — сервер обязан дублировать проверку роли/статуса. UI-скрытие — только для UX.
