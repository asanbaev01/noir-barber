# NOIR — Premium Barber Club · Phase 1: Inspection, Architecture, Plan

Status: **awaiting approval** · Date: 2026-12-10 · No application code written yet.

---

## 1. Repository inspection

The workspace `C:\montazh` is **not a git repository**. It holds several unrelated projects; none of them is a NOIR or barbershop project.

| Path | What it is | Relevance to NOIR |
|---|---|---|
| `video/`, `tools/`, `work/`, `forge/`, `sfx/`, `models/`, `.venv/` | Remotion + Python video-editing pipeline | None, do not touch |
| `lesson-card/` | React 18 + Vite + Tailwind 3 QR lesson-card app (Netlify) | None, do not touch |
| `nooruz/nooruz-market/` | React 19 + Vite frontend, Express + Mongoose backend, Vitest, Supertest, Playwright, `mongodb-memory-server` dev mode | **Useful reference** for proven versions on this machine. Not reused as code. |
| `.claude/launch.json` | Dev-server configs for lesson-card and nooruz | NOIR entries get added here in Phase 2/4 |
| `CLAUDE.md` | Instructions for the video pipeline | Not applicable to NOIR |

**Decision:** create NOIR as a **new, self-contained project in `C:\montazh\noir-barber\`** with its own `git init`. No existing files get modified, overwritten or deleted.

### Local environment

| Item | Found | Consequence |
|---|---|---|
| Node.js | v22.14.0, npm 10.9.2 | Fine for Vite 7 / Express 5 / Mongoose 8 |
| git | 2.51 | Fine |
| MongoDB server | **not installed** | Local DB via `mongodb-memory-server` |
| mongod binary cache | `mongod 8.2.6` already cached (from nooruz) | In-memory **replica set** works offline → transactions testable locally |
| Docker | Installed, **daemon not running** | Not required; optional `docker-compose.yml` for a persistent local Mongo |
| Playwright browsers | none installed | Install **Chromium only** (~150–300 MB) in Phase 11 |
| **Disk C:** | **5.4 GB free of 238 GB (98% full)** | **Main local risk**, see §6 |

### Reference images you sent

1. Black-and-gold interior: lacquered black panels, brass chair frames, marble, warm backlit mirrors. This sets the **mood and photo-grading target** for NOIR.
2. "Barber Elite" landing page: big serif display headline with a coloured second line, portrait cut-out hero, floating review cards, "Our Story" split section. Useful **layout patterns**. NOIR keeps its own brand and does not copy that page.
3. Dark mobile booking app: date-chip row, two-column time grid with disabled slots, service toggles with live price, sticky bottom CTA. This is the **UX model for the booking flow**.

Adaptation: the references use a saturated yellow (#F5C518-ish). NOIR uses the specified muted gold `#C6A56B` / `#E4C994`, which reads more "club" and less "app".

---

## 2. Architecture

```
noir-barber/                 npm workspaces monorepo
├─ client/                   React 19 + TS + Vite → Vercel
├─ server/                   Express 5 + TS + Mongoose → Render
├─ shared/                   Zod schemas, enums, types used by BOTH sides
├─ e2e/                      Playwright tests (spins up server + client)
├─ docs/                     architecture, API, deployment, runbooks
├─ .env.example files        (client/.env.example, server/.env.example), no real secrets
└─ README.md
```

**Why a `shared` package:** one Zod schema per request body (e.g. `createAppointmentSchema`) validates the form on the client (React Hook Form resolver), validates the request on the server, and generates the Swagger spec (`@asteasolutions/zod-to-openapi`). The API docs and validation can't drift apart, and the types are identical on both ends.

### 2.1 Frontend (`client/src`)

```
app/          router, providers (QueryClient, Auth), error boundary
layouts/      PublicLayout, DashboardLayout (customer/barber/admin variants)
components/   ui/ design-system primitives (Button, Input, Dialog, Sheet, Table,
              Skeleton, EmptyState, Badge, Toast, DatePicker, …)
features/     auth/ booking/ services/ barbers/ gallery/ reviews/
              customer/ barber-dash/ admin/ (each: api.ts hooks, components, pages)
pages/        route-level public pages
services/     http client (fetch wrapper with access-token + refresh-on-401 queue)
hooks/ utils/ types/ styles/ (tokens.css, fonts)
```

- **Routing:** React Router 7 (data mode). Lazy-loaded route chunks per area, so the public site doesn't download admin code.
- **Server state:** TanStack Query only. No Redux. Small UI state lives in React context.
- **Auth on the client:** the access token is kept **in memory** and the refresh token is an httpOnly cookie. On reload, `POST /auth/refresh` silently restores the session. Nothing auth-related goes to localStorage.
- **Route guards:** `<RequireRole roles={['admin']}>`. These are UX only; the server enforces every rule.
- **Design system:** Tailwind v4 with the palette as CSS variables (`@theme`). Typography: an editorial serif display face (e.g. *Cormorant Garamond* or *Playfair Display*) + a clean grotesk for UI (*Inter* / *Manrope*), self-hosted via Fontsource. Framer Motion for page transitions, reveal-on-scroll, and booking step transitions, all with `prefers-reduced-motion` respected.
- **Mobile tables:** every admin/barber table renders as stacked cards below `md`.

### 2.2 Backend (`server/src`)

```
config/       env.ts (Zod-validated env, app refuses to boot if invalid), db.ts, logger
models/       Mongoose models (§3)
validators/   re-exports from shared + server-only schemas
middleware/   authenticate, authorize(roles), validate(schema), rateLimit,
              errorHandler, notFound, requestId
services/     auth, booking (availability + reservation), appointment (status machine),
              analytics, notification (outbox), media (Cloudinary), settings
controllers/  thin HTTP layer → services
routes/       /api/auth, /services, /categories, /barbers, /appointments,
              /reviews, /gallery, /admin/*, /me/*
jobs/         notification worker, reminder scheduler, expired-pending cleanup
utils/        time (tz helpers), pagination, ApiError
docs/         OpenAPI generation → /api/docs (Swagger UI)
scripts/      seed-demo.ts, create-admin.ts
```

- Express 5 (native async error propagation), `helmet`, `cors` (explicit origin allow-list), `express-rate-limit` (strict on `/auth/*`, moderate on booking), `cookie-parser`, `pino` logging (secrets redacted), `compression`.
- Errors: a single `ApiError(status, code, message, details)` → JSON `{ error: { code, message, details } }`. Stack traces never leave the server in production.
- Pagination contract everywhere: `?page&limit&sort&order` + filters → `{ data, meta: { page, limit, total, pages } }`.

### 2.3 Data model (§4 of your spec, with the additions needed to make it correct)

All models from the spec are kept. The additions/changes:

| Model | Addition | Why |
|---|---|---|
| **Category** | `name`, `slug`, `order`, `isActive` | Spec lists Categories in admin; Service.category becomes a ref |
| **Service** | `slug`, `order`; `duration` must be multiple of 5 min | Clean URLs; slot grid alignment |
| **Barber** | `slug`, `serviceIds[]` (services this barber performs), `ratingCount` | Booking step 2 filters barbers by service; rating is recomputed from approved reviews, never written by clients |
| **Appointment** | `localDate` ("YYYY-MM-DD" in business TZ), `serviceSnapshot {name, price, duration}`, `currency`, `statusHistory[]`, `cancelledBy`, `reminderSentAt` | History stays correct after a price/name change; revenue is computed from the snapshot; status changes are auditable |
| **SlotLock** *(new)* | `barberId`, `slot` (UTC Date of a 5-min cell), `appointmentId`; **unique index on (barberId, slot)** | Atomic double-booking prevention, see §4 |
| **RefreshToken** *(new)* | `userId`, `tokenHash`, `familyId`, `expiresAt`, `revokedAt`, `replacedBy`, `userAgent`, `ip`; TTL index | Rotation + reuse detection; raw tokens are never stored |
| **NotificationJob** *(new, outbox)* | `channel` (email/telegram/in_app), `payload`, `status`, `attempts`, `nextAttemptAt`, `lastError` | Retryable, non-blocking delivery |
| **GalleryItem** *(new)* | `image`, `alt`, `caption`, `barberId?`, `serviceId?`, `order`, `isPublished` | Spec has Gallery in admin + public site |
| **User** | `telegramChatId?`, `favoriteBarberIds[]`, `tokenVersion` | Telegram delivery, favourites, "log out everywhere" |
| **Settings** | singleton; `bookingSettings: { slotIntervalMin (15/30), minLeadTimeMin, maxAdvanceDays, cancellationWindowHours, autoConfirm, pendingExpiryMin }`, `workingHoursDefault`, `socials` | Configurable booking rules; KGS + Asia/Bishkek defaults |

Key indexes: `User.email` unique (lower-cased), `Appointment {barberId, startTime}`, `{customerId, startTime}`, `{status, startTime}`, `{localDate}`, `Review.appointmentId` unique (one review per appointment), `WorkingHours {barberId, dayOfWeek}` unique, `BlockedTime {barberId, startTime, endTime}`, `SlotLock {barberId, slot}` unique.

**Server never trusts** client-supplied price, role, status, `customerId`, `barberId` ownership or `endTime`. Price and end time are derived from the Service document; `customerId` comes from the JWT; status changes go through the state machine.

---

## 3. Auth & security design

- **Passwords:** bcrypt (cost 12). Password policy validated in shared schema.
- **Access token:** JWT, 15 min, `{ sub, role, tv }` (tv = tokenVersion), signed HS256 with a dedicated secret.
- **Refresh token:** 256-bit random opaque string, 30-day lifetime, httpOnly + Secure + `SameSite=Lax` cookie, path `/api/auth`. Stored as a SHA-256 hash. **Rotation on every refresh.** If an already-rotated token is presented again, that is reuse: the whole family gets revoked and the user must log in again.
- **CSRF:** cookie is only sent to `/api/auth/*`; refresh/logout additionally check the `Origin` header against the allow-list.
- **Roles:** `customer` (self-registration), `barber` (created by admin, linked via `Barber.userId`), `admin` (**CLI only:** `npm run create-admin` prompts for email + password interactively and never echoes or logs it; there is no HTTP endpoint).
- **Authorization:** `authorize('admin')` at the route level plus **ownership checks in services** (a barber query is always scoped `barberId = req.user.barberId`; a customer is always scoped to `customerId = req.user.id`). Tested explicitly.
- **Response hygiene:** `passwordHash` has `select: false` and a `toJSON` transform strips internals; tokens never appear in logs.
- **Env:** Zod-validated at boot; `.env` is gitignored; `.env.example` contains placeholders only.

---

## 4. Booking engine design (critical path)

### 4.1 Time model
- **Business timezone** from Settings (default `Asia/Bishkek`, UTC+6, no DST). All instants are stored as **UTC `Date`**; `localDate` is stored for day-level queries.
- Working hours are **local wall-clock** strings (`"10:00"`–`"21:00"`) per barber per weekday. Conversion uses `date-fns` + `@date-fns/tz` in one `utils/time.ts` module only.
- Server is the clock authority: "past" and "lead time" are evaluated with server `now`.

### 4.2 Availability (`GET /api/appointments/available-slots?barberId&serviceId&date`)
1. Load the barber (active, performs the service), the service duration, settings, and the barber's WorkingHours for that weekday. If it's a day off, return `[]` with `reason: 'day_off'`.
2. Build candidate starts from opening time stepping by `slotIntervalMin`, where `start + duration ≤ closing`.
3. Subtract `BlockedTime` intervals and existing appointments with status `pending | confirmed` (intervals overlap if `a.start < b.end && b.start < a.end`).
4. Drop starts earlier than `now + minLeadTimeMin` or later than `maxAdvanceDays`.
5. Return `{ slots: [{ start, end, label }] }` in UTC plus the local label.

### 4.3 Reservation: how double booking is made impossible
MongoDB has no range-exclusion constraint, so overlap is made **unique-key-checkable**:

- Time is divided into fixed **5-minute cells**. A 45-min appointment at 14:00 occupies 9 cells.
- `POST /api/appointments` runs **inside a MongoDB transaction**:
  1. Re-run the full availability rules for that exact start (working hours, blocked time, lead time, barber–service, past).
  2. `insertMany` one `SlotLock` per cell with the unique index `(barberId, slot)`.
  3. Insert the Appointment (price/duration from DB snapshot).
  4. Insert the `NotificationJob` outbox rows.
  5. Commit. A **duplicate-key error → `409 SLOT_TAKEN`**, and the client refreshes the slots and tells the user.
- Two requests for overlapping times always collide on at least one shared cell, so exactly one wins, even across multiple server instances.
- Cancel / no-show / expiry delete the appointment's locks in the same transaction as the status change. `completed` keeps them (history).
- The cell size (5 min) is independent of the *display* interval (15/30 min), so admins can change the interval without invalidating existing locks.
- Admin creating a `BlockedTime` that overlaps existing bookings is rejected with a list of conflicts (or requires explicit cancel of those appointments).

Transactions require a replica set: **MongoMemoryReplSet** locally/tests, **MongoDB Atlas** (replica set by default) in production.

### 4.4 Status machine
```
pending ──confirm──▶ confirmed ──complete──▶ completed
   │                    │ └────no_show─────▶ no_show
   └──cancel──▶ cancelled ◀──cancel──┘
```
- Customer: may cancel own `pending/confirmed` only if `start − now ≥ cancellationWindowHours`.
- Barber: confirm / complete / no_show **own** appointments; complete/no_show only after start time.
- Admin: any valid transition. Every invalid transition → `409 INVALID_TRANSITION`.
- `autoConfirm` setting: bookings may go straight to `confirmed`. Unconfirmed `pending` bookings can auto-expire after `pendingExpiryMin` (job).

### 4.5 Booking UX
Steps: Service → Barber (or "Any available") → Date (chip strip like reference 3) → Time grid (disabled slots shown, not hidden) → Confirm (summary, notes, login/register inline if anonymous) → Confirmation screen + "Add to calendar" (.ics). Progress is kept in the URL query (`?service=&barber=&date=`), so refresh/back works and links are shareable. Sticky bottom CTA on mobile.

---

## 5. Notifications

- **Outbox pattern:** booking/status transactions only *insert* `NotificationJob` rows, so delivery can never block or roll back a booking.
- **Worker** (`jobs/notificationWorker`): polls every N s, claims jobs atomically (`findOneAndUpdate status: queued → processing`), sends, and marks `sent` or reschedules with exponential backoff (max 5 attempts → `failed`, visible in admin Notifications).
- **Reminder scheduler:** every 5 min, enqueue reminders for confirmed appointments starting in ~24h and ~2h (idempotent via `reminderSentAt`).
- **Channels** behind one interface `NotificationChannel.send(job)`:
  - `in_app`: writes the `Notification` document (bell icon in dashboards).
  - `email`: provider adapter (**Resend** API, or SMTP via Nodemailer), with branded HTML templates.
  - `telegram`: Bot API `sendMessage`. Admin/barber chat IDs configured in admin; customers can link via a `t.me/<bot>?start=<one-time-token>` deep link.
  - When credentials are missing, the adapter is **`disabled`**: jobs are marked `skipped: not_configured`, admin shows a clear "live delivery requires configuration" banner. No fake "sent".

---

## 6. Risks & mitigations

| # | Risk | Impact | Mitigation |
|---|---|---|---|
| R1 | **Disk C: 98% full (5.4 GB free)** | npm installs (~700 MB–1 GB with dev deps), Playwright Chromium, builds could fail or fill disk | Single workspace install (deduped), Chromium only, no Docker images. **Recommend freeing ≥10 GB** (e.g. the two promo MP4s ≈ 95 MB are small; old `node_modules` / video `out/` renders are bigger). I will not delete anything myself. |
| R2 | **Cross-site cookies** (Vercel ↔ Render are different sites). Safari/Chrome block third-party cookies, so refresh breaks | Users get logged out on reload | Vercel **rewrite `/api/*` → Render**, so the browser sees one origin, the cookie is first-party and `SameSite=Lax` works. Documented in deployment phase. |
| R3 | Render free tier **sleeps** after 15 min idle | Cold starts ~30–60 s; in-process reminder worker doesn't run while asleep | Paid instance (recommended for reminders), or an external cron ping / Render Cron Job hitting a protected `/internal/jobs/tick` endpoint. Documented explicitly. |
| R4 | Transactions need a replica set | Booking fails on standalone Mongo | Atlas in prod; MongoMemoryReplSet locally. Boot-time check refuses to start on standalone. |
| R5 | Timezone/date bugs | Wrong slots, off-by-a-day | One tz module, UTC storage, explicit tests across midnight and month boundaries |
| R6 | **Images:** "individual relevant photos, never reused" | Placeholder/AI-looking site; licensing issues | Use either your own photos, or individually selected **Unsplash** photos (free commercial licence) uploaded to Cloudinary via a seed manifest with credits. Admin can replace any image. Never hot-link random URLs. |
| R7 | Demo data vs "no fabricated statistics" | Fake numbers in analytics | Seed script is **opt-in** (`npm run seed:demo`), marks records `isDemo: true`, admin shows a "demo data" badge and offers a one-click purge. Production starts empty with beautiful empty states. |
| R8 | Scope (12 phases, 4 apps) | Long timeline, context drift | Phase gating as you defined; each phase ends green on typecheck/lint/tests/build |
| R9 | Email/Telegram/Cloudinary credentials not available now | Can't verify live delivery | Adapters + contract tests with mocked HTTP; live test when you provide keys in `.env` (never pasted in chat) |
| R10 | Customer Telegram requires the user to start the bot first | Can't message customers by phone number | Deep-link linking flow; email remains the primary customer channel |

---

## 7. Dependency plan (exact versions pinned at install time)

Chosen for stability and mutual compatibility on Node 22; the latest stable minor of each is pinned via lockfile and verified with a build before commit.

- **client:** react 19, react-dom 19, react-router 7, @tanstack/react-query 5, react-hook-form 7, @hookform/resolvers, zod 4, framer-motion, lucide-react, tailwindcss 4 + @tailwindcss/vite, @fontsource/*, date-fns 4 + @date-fns/tz, clsx + tailwind-merge (dev: vite 7, @vitejs/plugin-react, vitest, @testing-library/react, jsdom, msw for component tests only)
- **server:** express 5, mongoose 8, zod 4, jsonwebtoken, bcrypt (or bcryptjs if native build fails on Windows), helmet, cors, cookie-parser, express-rate-limit, pino, compression, swagger-ui-express, @asteasolutions/zod-to-openapi, cloudinary, resend (or nodemailer), date-fns + @date-fns/tz (dev: tsx, vitest, supertest, mongodb-memory-server)
- **root/e2e:** typescript 5.x, eslint 9 flat config + typescript-eslint, prettier, @playwright/test, concurrently
- Explicitly **not** added: Redux, axios, moment, UI kits (MUI/Chakra/shadcn generator), Bull/Redis (outbox in Mongo is enough at this scale).

---

## 8. Implementation plan by phase

Each phase ends with: typecheck ✔ lint ✔ tests ✔ build ✔, a written summary (changed files, commands, real test output, open issues, how to run), and **a stop for your approval**.

| Phase | Deliverables | Acceptance |
|---|---|---|
| **2 · Design system & FE foundation** | Monorepo scaffold, git init, workspaces, tsconfig/eslint/prettier, tokens, fonts, UI primitives (Button, Input, Select, Dialog, Sheet, Toast, Skeleton, EmptyState, Badge, Card, Table→Cards), Public & Dashboard layouts, nav (desktop + mobile drawer), router with lazy routes, `/styleguide` dev page | Primitives unit-tested; Lighthouse a11y ≥ 95 on styleguide; responsive at 360/768/1280 |
| **3 · Public website** | Home (all 11 sections), Services, Barbers, Barber Details, Gallery (lightbox), About, Reviews, Contact, Booking shell, Login, Register. Data from typed API hooks; until Phase 4 they show real loading/empty/error states, **not fake data** | Every link/CTA routes correctly; visual review screenshots at 3 widths |
| **4 · Backend & DB** | Express app, env validation, all models + indexes, Services/Categories/Barbers/Gallery/Settings CRUD, pagination, error handling, Swagger at `/api/docs`, opt-in demo seed with curated images | Supertest CRUD tests on in-memory replica set; Swagger lists every endpoint |
| **5 · Auth & authorization** | register/login/refresh/logout/me, rotation + reuse detection, rate limits, `create-admin` CLI, client auth provider + guards + silent refresh | Tests: rotation, reuse → family revoked, role matrix (customer/barber/admin × endpoints) |
| **6 · Booking engine** | Availability service, SlotLock reservation in transaction, status machine, cancellation rules, booking wizard UI wired to API | Tests: overlap, **concurrent `Promise.all` of N identical bookings → exactly 1 succeeds**, day off, blocked time, past, lead time, tz boundaries |
| **7 · Customer dashboard** | Profile, upcoming/history, details, cancel (with confirm dialog), favourites, review completed appointments | Ownership tests; E2E book → see → cancel |
| **8 · Barber dashboard** | Today, upcoming, weekly calendar, own working hours & blocked time, status actions, customer info (limited fields), personal stats | Barber cannot read another barber's data (tests) |
| **9 · Admin dashboard & analytics** | Overview, Analytics (aggregation pipelines with tz-correct date ranges), Appointments, Barbers (creates linked barber user), Customers, Services, Categories, Schedules, Blocked time, Reviews moderation, Gallery (Cloudinary signed upload), Notifications log, Settings | Analytics tests against known fixtures; empty states with zero data |
| **10 · Notifications** | Outbox, worker, reminders, in-app bell, email + Telegram adapters, templates, admin delivery log & retry | Tests: job retry/backoff, booking succeeds while provider is failing |
| **11 · Testing, security, optimisation** | Playwright suite (guest booking, customer, barber, admin flows) on Chromium + mobile viewport, security pass (headers, rate limits, injection, authz fuzz), bundle analysis, image optimisation, a11y audit | All suites green, reported with real output |
| **12 · Deployment & docs** | `vercel.json` (rewrite `/api`), `render.yaml`, Atlas setup guide, env reference, admin bootstrap runbook, README, backup notes | Production build of both apps passes; step-by-step deploy guide |

---

## 9. Decisions I need from you before Phase 2

1. **Project location:** `C:\montazh\noir-barber\` (new folder, own git repo). OK, or another path?
2. **UI language:** English only, Russian only, or RU + EN (+ KG) with an i18n switch? This affects Phase 2 structure, and adding i18n later is costly.
3. **Photos:** your own photos, or should I curate individual Unsplash photos (credited, uploaded to Cloudinary)?
4. **Disk space:** can you free ≥ 10 GB on C: before Phase 2 installs dependencies?
5. Email provider preference: **Resend** (simplest) or SMTP (e.g. Gmail/Yandex)?
