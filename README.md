<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:0d1117,100:161b22&height=180&section=header&text=N5DEAL&fontSize=40&fontColor=e6edf3&fontAlignY=42&desc=M%26A%20marketplace%20prototype%20with%20server-enforced%20RBAC&descSize=15&descColor=8b949e&descAlignY=64" width="100%"/>

<p><i>A three-role marketplace for M&A opportunities and financial assets: sellers list deals, buyers search and reach out, platform managers moderate.</i></p>

<img src="https://img.shields.io/badge/Next.js_15-161b22?style=for-the-badge&logo=nextdotjs&logoColor=58a6ff"/>
<img src="https://img.shields.io/badge/TypeScript-161b22?style=for-the-badge&logo=typescript&logoColor=58a6ff"/>
<img src="https://img.shields.io/badge/Prisma-161b22?style=for-the-badge&logo=prisma&logoColor=58a6ff"/>
<img src="https://img.shields.io/badge/PostgreSQL-161b22?style=for-the-badge&logo=postgresql&logoColor=58a6ff"/>
<img src="https://img.shields.io/badge/Zod-161b22?style=for-the-badge&logo=zod&logoColor=58a6ff"/>
<img src="https://img.shields.io/badge/Tailwind_CSS-161b22?style=for-the-badge&logo=tailwindcss&logoColor=58a6ff"/>

</div>

<br/>

N5Deal is a prototype built for a technical assignment. It has three roles (Seller, Buyer, Platform Manager), real persistence, seeded demo data, and role-based access control enforced on the server. It is not production software: see [Status and roadmap](#status-and-roadmap).

## Highlights

- **Immediate suspend/remove.** Sessions are stateless JWTs (HS256, `jose`) in an httpOnly cookie, but the guard re-reads the user row on every protected request, so an admin action takes effect at once with no session table.
- **Soft-delete only.** `User.status` and `Asset.status` are enums; no row is deleted, and every foreign key to `User` is `onDelete: Restrict`, so deal and chat history survives moderation.
- **Append-only audit trail.** Every Platform Manager action (suspend, reinstate, remove, asset status change, archive) is recorded in `AuditLog` with before/after values.
- **Private negotiations.** Only the two participants can read a conversation; Platform Managers see account and asset state, not message bodies.
- **Validated boundaries.** Zod schemas for every route group live in `lib/validation/`; filters are plain URL search params rendered by Server Components, so filtered views are shareable links.
- **Deterministic demo data.** `prisma/seed.ts` upserts 22 accounts, assets and conversations with fixed ids, including deliberate edge cases (suspended and removed accounts, an empty thread, a buyer with no matching assets).

## Architecture

```mermaid
erDiagram
    User ||--o| SellerProfile : has
    User ||--o| BuyerProfile : has
    User ||--o{ Asset : sells
    User ||--o{ Conversation : "buyer or seller"
    User ||--o{ Message : sends
    User ||--o{ AuditLog : "performs (manager)"
    BuyerProfile ||--o{ BuyerIndustryInterest : has
    BuyerProfile ||--o{ BuyerRegionInterest : has
    Asset ||--o{ Conversation : "discussed in"
    Conversation ||--o{ Message : contains
    User {
        Role role "SELLER BUYER PLATFORM_MANAGER"
        AccountStatus status "ACTIVE SUSPENDED REMOVED"
    }
    Asset {
        AssetStatus status "DRAFT ACTIVE PENDING SOLD ARCHIVED"
        Int askingPrice "whole currency units"
    }
```

`Asset.sellerId` and `Conversation.buyerId/sellerId` point at `User`, so an ownership check is a single comparison against the session user. The full contract (RBAC matrix, API, status lifecycle) is in [`docs/architecture.md`](docs/architecture.md), written in Russian.

### Main pages

| Route | Audience | Purpose |
|---|---|---|
| `/` | public | Asset listing with filters |
| `/assets/[id]` | public | Asset detail |
| `/login`, `/register` | public | Auth (Seller and Buyer signup only) |
| `/seller`, `/seller/assets`, `/seller/assets/new` | Seller | Dashboard, own assets, create and edit |
| `/seller/buyers`, `/buyers/[id]` | Seller | Public buyer directory |
| `/buyer`, `/buyer/sellers`, `/sellers/[id]` | Buyer | Dashboard, seller directory |
| `/messages` | Buyer, Seller | Inbox and conversation threads |
| `/admin`, `/admin/users`, `/admin/assets`, `/admin/audit-logs` | Platform Manager | Stats, user and asset moderation, audit log |

REST handlers live under `app/api/` (`auth`, `assets`, `sellers`, `buyers`, `conversations`, `admin`).

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript strict |
| Database | PostgreSQL (Neon in the deployed setup) via Prisma 6 |
| Auth | Custom: bcryptjs + JWT HS256 (`jose`), httpOnly cookie `n5deal_session`, 7-day expiry |
| Validation | Zod at API boundaries |
| UI | Tailwind CSS 3, Phosphor icons, Server Components, no client state library |
| Tooling | tsx (seed), `tsc --noEmit`, `next lint` |

## Quick start

Requires Node.js 18+ and a PostgreSQL database (a local instance or a free Neon project).

```bash
npm install
# create .env with DATABASE_URL and AUTH_SECRET (see Configuration)
npx prisma migrate dev   # no migrations are committed; this creates the initial one
npm run db:seed          # idempotent
npm run dev              # http://localhost:3000
```

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`.

Demo logins (password `password123` for every account):

| Role | Email | Note |
|---|---|---|
| Platform Manager | `admin1@n5deal.dev` | full admin access |
| Seller | `seller1@n5deal.dev` | active, verified, published assets |
| Seller | `seller9@n5deal.dev` | suspended: read-only, mutations get 403 |
| Seller | `seller10@n5deal.dev` | removed: no access |
| Buyer | `buyer1@n5deal.dev` | active, matching assets, open threads |
| Buyer | `buyer8@n5deal.dev` | interests match no asset: empty-state case |

All 22 accounts (2 managers, 10 sellers, 10 buyers) are listed at the top of `prisma/seed.ts`.

## Configuration

`.env` is git-ignored; create it yourself.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string used by Prisma |
| `AUTH_SECRET` | yes | HS256 signing key; the app throws when issuing or verifying a session without it. Use a long random value |

## Project structure

```
app/             pages (public, seller/, buyer/, admin/, messages/) and api/ route handlers
components/      UI (cards, filters, forms, admin widgets) and lib/ client helpers
lib/
  auth/          password hashing, JWT, session cookie, RBAC guards
  validation/    Zod schemas per route group
  assets/        listing query and filter helpers
  conversations/ thread helpers
prisma/          schema.prisma, seed.ts
docs/            architecture.md (RBAC matrix, API contract; Russian)
.claude/         agent and skill definitions used during development
```

## Status and roadmap

This is a prototype built under a tight time budget. It was developed with Claude Code using a small architect / backend / frontend / seed / QA agent pipeline (definitions in `.claude/`).

Known limits, all visible in the code or schema:

- No automated tests: there is no test runner or test file in the repo. Verification was manual.
- No migrations are committed (removed when the project moved from SQLite to PostgreSQL).
- Asset search is a case-sensitive `contains` (a leftover from the SQLite era; see `lib/assets/query.ts`).
- Single currency in practice (USD); no payments, escrow, uploads, email verification, password reset, or real-time updates.
- Seller verification (`isVerified`) is a flag with no workflow behind it.

Next steps: Playwright smoke tests per role, committed migrations, case-insensitive search on PostgreSQL, buyer-to-asset match scoring from the existing industry, region and check-size fields, and polling or WebSockets for the inbox.
