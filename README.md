# N5Deal — M&A Marketplace Prototype

A working prototype of a marketplace for M&A opportunities and financial assets, built for the N5Deal
technical assignment. Three roles — **Seller**, **Buyer**, **Platform Manager** — with real persistence,
seeded demo data, and role-based access control enforced server-side.

## Quick start

Requirements: Node.js 18+.

```bash
npm install
npx prisma migrate dev      # creates prisma/dev.db and applies the schema
npm run db:seed             # idempotent — safe to re-run
npm run dev                 # http://localhost:3000
```

`.env` already contains working defaults for local development (`DATABASE_URL`, `AUTH_SECRET`) — no
external services or accounts are required.

### Demo logins

Password for every account: **`password123`**

| Role | Email | Notes |
|---|---|---|
| Platform Manager | `admin1@n5deal.dev` | full admin access |
| Seller | `seller1@n5deal.dev` | ACTIVE, verified, has published assets |
| Seller | `seller9@n5deal.dev` | SUSPENDED — read-only, mutations rejected |
| Seller | `seller10@n5deal.dev` | REMOVED — login rejected |
| Buyer | `buyer1@n5deal.dev` | ACTIVE, has matching assets and open threads |
| Buyer | `buyer8@n5deal.dev` | interests match zero seeded assets — empty-state edge case |
| Buyer | `buyer9@n5deal.dev` | SUSPENDED |
| Buyer | `buyer10@n5deal.dev` | REMOVED |

Full list of 22 seeded accounts (2 PM, 10 Sellers, 10 Buyers) is documented at the top of `prisma/seed.ts`.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15, App Router, TypeScript (strict) |
| Database | SQLite via Prisma ORM |
| Auth | Custom: bcrypt + JWT (HS256, `jose`) in an httpOnly cookie |
| Client state | Server Components + URL search params (no client store) |
| Validation | Zod at every API boundary |
| Styling | Tailwind CSS, custom design tokens |

Full architecture — data model, ER diagram, RBAC matrix, complete API contract — is in
[`docs/architecture.md`](docs/architecture.md).

## Key technical decisions

- **SQLite over Postgres.** The requirement was real persistence, not a specific database. SQLite gives
  that with zero external infrastructure — a reviewer runs three commands and has a working app with a
  real database file on disk, not an in-memory mock. Prisma abstracts the SQL dialect, so moving to
  Postgres later is a `provider` change plus a migration regen, not a rewrite.
- **Custom auth instead of NextAuth/Clerk/Auth0.** RBAC here hinges on custom claims (`role`, `status`)
  and on suspend/remove taking effect *immediately* — the guard re-reads the user row from the database on
  every protected request rather than trusting a cached session, so there's no stale-session window between
  an admin suspending someone and that account losing access. A general-purpose auth library adds an
  adapter layer for a problem that's ~120 lines of bcrypt + JWT here, with full control over that guarantee.
- **Soft-delete everywhere, never a hard `DELETE`.** `User.status` and `Asset.status` are enums
  (`ACTIVE/SUSPENDED/REMOVED`, `DRAFT/ACTIVE/PENDING/SOLD/ARCHIVED`) rather than a boolean flag or a real
  row deletion. A Platform Manager "removing" a seller must not orphan that seller's asset history or the
  buyer conversations referencing them — every foreign key to `User` is `onDelete: Restrict`.
- **Money as `Int` in whole currency units, not `Decimal`.** SQLite has no native decimal type, and
  Prisma's `Decimal` doesn't serialize across the Server→Client Component boundary without manual
  conversion. Prototype price ranges ($100K–$50M) are far below `Int` limits, so this trades unneeded
  precision for a much simpler data flow.
- **Server Components + URL search params for all filtering, no client state library.** Every listing
  (assets, buyers, sellers, admin tables) reads filters from `searchParams` and renders server-side. Filtered
  views are shareable links, the browser back button works correctly, and there's no risk of client state
  drifting from what the server actually returned — at the cost of a full page navigation per filter change,
  which is an acceptable tradeoff for a data-dense B2B tool, not a consumer feed.
- **`Asset.sellerId` and `Conversation.{buyerId,sellerId}` point at `User.id`, not the role profile.**
  Ownership checks collapse to one comparison against `session.user.id` instead of a join through
  `SellerProfile`.
- **Buyer industry/region interests as join tables, not string arrays.** SQLite has no array column type;
  a join table (`BuyerIndustryInterest`, `BuyerRegionInterest`) gives an exact `some: { industry: X }` match
  instead of a fragile `contains` on a CSV string.
- **A Platform Manager cannot read message bodies**, only conversation/message counts. Buyer↔Seller
  correspondence around a specific deal is treated as private by default; moderation works on account and
  asset status, not on reading private negotiations.

## Assumptions

- Single currency (USD) throughout the prototype; the schema carries a `currency` field per asset/profile
  for future multi-currency support, but no conversion logic exists.
- A user has exactly one role for the lifetime of the account, fixed at registration; there is no
  seller-and-buyer dual account and no self-service role change.
- Registration is public for Seller/Buyer only; Platform Manager accounts are provisioned only via seed —
  there is no public path to becoming an admin.
- Either side may open a conversation (a Seller can message a Buyer from the directory, and vice versa) —
  the assignment describes both directions symmetrically ("contact a Buyer" / "contact a Seller"), so no
  artificial restriction was added on who speaks first.
- No document/file uploads, no escrow or payments, no email verification or password reset — all out of
  scope for a 24h prototype whose goal is to demonstrate the marketplace flows, not a deal-closing platform.
- No real-time layer (WebSockets/polling): messages and unread counts refresh on navigation, which is a
  deliberate scope cut given the time budget, not an oversight.
- Search is a case-sensitive SQL `contains` — SQLite's Prisma connector doesn't support
  `mode: 'insensitive'`. Full-text search / fuzzy matching was out of scope.

## AI tools and agent workflow used

This was built with Claude Code, structured as a small multi-agent pipeline rather than one long freeform
session — the goal was to keep each stage's output reviewable on its own before the next stage consumed it.

1. **`architect`** (Opus) — designed the data model, RBAC rules, and full API contract *before* any
   application code existed, writing `docs/architecture.md` and `prisma/schema.prisma`. This was reviewed
   and confirmed by the developer before implementation started, and re-invoked once afterward to reconcile
   the doc with a couple of response-shape details that were pinned down mid-implementation (see below).
2. **`backend`**, **`frontend`**, **`seed`** (Sonnet) — ran in parallel against the confirmed contract, each
   scoped to non-overlapping directories (`app/api/`+`lib/` · `app/(routes)/`+`components/` ·
   `prisma/seed.ts`) specifically so they wouldn't collide on the same files.
3. **`qa`** (Sonnet) — ran last, after all three landed: full build/typecheck, manual end-to-end walkthroughs
   of all three role flows, targeted re-verification of the status-transition table and every `User`-touching
   API response for `passwordHash` leakage, plus RBAC/ownership/edge-case testing.

Two things worth being explicit about, since "using AI without losing ownership" is part of what's being
evaluated:

- **A real bug was caught and fixed during this process**: the backend agent found that
  `PATCH /api/admin/users/:id/status` was returning a raw Prisma row that leaked `passwordHash` in the JSON
  response, fixed it with an explicit safe `select`, and then audited every other `User`-touching query in
  the codebase for the same class of bug. QA independently re-verified this afterward by inspecting live
  HTTP responses, not just trusting the agent's own report.
- **The contract drifted slightly during parallel implementation** — the backend and frontend agents agreed
  on some response-shape details (e.g., profile endpoints returning a flattened object instead of a
  `{ user, profile }` wrapper) that weren't pinned down at the field level in the original architecture doc.
  Rather than accepting that silently, the architecture doc was updated afterward to match what was actually
  built and tested, so the doc stays the source of truth rather than a stale plan.

Every agent handoff in this pipeline was reviewed by the developer before the next stage started (schema
review before implementation, QA report review before writing this README) — the agents did the drafting
and cross-checking, decisions and final sign-off stayed human.

## What I'd improve with more time

- **Automated tests.** QA validated everything manually (API calls + rendered SSR output) rather than
  through a checked-in test suite — there's no `vitest`/`@playwright/test` in this repo yet. A handful of
  Playwright smoke tests per role (register → core action → verify persistence after refresh) would be the
  highest-value addition.
- **Idempotency for asset creation.** Conversation creation is guaranteed idempotent by contract; a raw
  double `POST /api/assets` (bypassing the UI's disabled-submit-button guard) currently creates two draft
  rows. Low risk given the UI already prevents it, but worth closing at the API layer too.
- **Multi-language support.** Everything is currently English/enum-driven with Russian UI labels for enum
  values; a real i18n layer (`next-intl` or similar) was out of scope for the time budget.
- **AI-assisted product features.** The assignment calls out smart filtering/suggestions as a "plus" — a
  natural next step would be a buyer↔asset match score (using the existing `Industry`/`Region`/check-size
  fields already in the schema) or a smart free-text search that maps a query like "profitable SaaS company
  in Europe under $5M" onto the structured filters, rather than a literal `contains` match.
- **Case-insensitive search.** Currently a known SQLite/Prisma limitation rather than a fixed design choice;
  moving to Postgres (already a low-cost migration per the stack decision above) would unlock
  `mode: 'insensitive'` directly.
- **Real-time updates.** Inbox unread counts and new messages currently require a page refresh; polling or
  a WebSocket channel would remove that friction.
- **Deployment.** The prototype runs locally against SQLite by design (zero-setup review); a hosted demo
  would need a switch to a networked database (Postgres on a managed provider) since SQLite's single file
  doesn't suit most serverless hosts.

## Project structure

```
app/
  (public pages)        listing, asset detail, login/register
  seller/, buyer/        role dashboards (assets, profile, buyer/seller directory)
  admin/                 Platform Manager console (users, assets, audit log)
  messages/               inbox + conversation thread
  api/                    all route handlers (see docs/architecture.md §5 for the full contract)
components/               reusable UI (AssetCard, StatusBadge, FilterSidebar, admin widgets, …)
lib/
  db.ts                   Prisma client singleton
  auth/                   password hashing, JWT, session cookie, RBAC guards
  validation/             Zod schemas per route
  assets/                 asset query/filter/transition helpers
prisma/
  schema.prisma           data model
  seed.ts                 demo data (idempotent, documented logins at the top)
docs/
  architecture.md         full architecture, ER diagram, RBAC matrix, API contract
```
