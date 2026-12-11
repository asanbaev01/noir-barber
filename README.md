<div align="center">

# NOIR — Premium Barber Club

**A full-stack booking platform for a premium barbershop in Bishkek.**
Black & gold design, online booking with real-time slot protection, and separate areas for clients, barbers and administrators.

[![License: MIT](https://img.shields.io/badge/license-MIT-c6a56b.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%E2%89%A5%2022.12-151515.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-6-151515.svg)
![Firebase](https://img.shields.io/badge/Firebase-Emulator%20Suite-151515.svg)

Кыргызча · Русский · English

</div>

<p align="center">
  <img src="docs/phase-2-screenshots/01-home-hero-desktop-ky.jpg" alt="NOIR home page, desktop, Kyrgyz" width="68%" />
  &nbsp;
  <img src="docs/phase-2-screenshots/02-home-hero-mobile-ky.jpg" alt="NOIR home page, mobile, Kyrgyz" width="24%" />
</p>

## Features

**Public website**

- Home, services and prices, barbers with profiles, gallery, about, reviews and contact pages.
- Four-step booking: service → barber (or "any available barber") → date and time → confirmation.
- Prices, durations and free slots always come from the server; the confirmation screen offers an `.ics` calendar file.

**Client area** (`/account`)

- Overview, upcoming visits and history, appointment details.
- Cancellation with confirmation, allowed until the cancellation window set by the club.
- Reviews for completed visits, favourite barbers, profile and password reset.
- In-app notification bell.

**Barber area** (`/barber`)

- Today, upcoming appointments and a week calendar.
- Confirm, complete or mark visits as no-show.
- Own working hours and blocked time (breaks, days off), own clients and statistics.

**Admin area** (`/admin`)

- Overview and analytics (revenue, completed visits, new clients; charts with a table view).
- Appointments with filters; barbers, services, categories, working hours and blocked time.
- Staff sign-in accounts for barbers, customer management (disable / enable).
- Review moderation, gallery uploads to Firebase Storage, notification log with retry, business settings.

**Booking and notifications**

- No double booking: slots are locked in a Firestore transaction; a lost race returns `409 SLOT_TAKEN`.
- Booking rules are enforced on the server: slot step, minimum notice, booking horizon, at most 3 upcoming bookings per client.
- Notifications through an outbox: in-app, e-mail (Resend) and Telegram, with retries.
  Reminders are sent 24 h and 2 h before confirmed visits.
- Channels without credentials are skipped and logged as `not_configured`.

**Security**

- Roles (`customer`, `barber`, `admin`) are Firebase Auth custom claims, checked on the server for every request.
- Administrators can only be created from the CLI (`npm run create-admin`); there is no public admin sign-up.
- The client never sends prices, roles, statuses or user IDs that the server trusts.
- Firestore and Storage security rules have their own test suite.

## Languages

The interface is fully translated into **Kyrgyz (default)**, **Russian** and **English** and can be switched at any time.
Dictionaries live in `client/src/i18n/locales/` (`ky.ts`, `ru.ts`, `en.ts`). Kyrgyz dates are formatted by the project
itself, because Chromium ships without Kyrgyz date data.

## Tech stack and architecture

| Layer    | Technologies                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------- |
| Client   | React 19, React Router 7, Vite 8, Tailwind CSS 4, TanStack Query 5, React Hook Form, Zod 4, Framer Motion       |
| Backend  | Cloud Functions for Firebase (2nd gen, `europe-central2`): Express 5 API, Firestore trigger, scheduled function |
| Firebase | Authentication, Cloud Firestore, Cloud Storage, Hosting, Secret Manager                                         |
| Shared   | `@noir/shared`: TypeScript contracts, Zod schemas and booking rules used by both client and server              |
| Tooling  | npm workspaces, TypeScript 6, ESLint, Prettier, Vitest, Testing Library, Firebase Emulator Suite                |

```
Browser (React SPA)
  ├─ Firebase Auth SDK ── sign-in, registration, password reset, ID tokens
  ├─ Firebase Storage SDK ── admin gallery uploads (public/ only)
  └─ fetch /api/** ── Firebase Hosting rewrite ──► Cloud Function "api" (Express)
                                                     ├─ verifies ID token + custom claims
                                                     └─ Firestore (Admin SDK)
Firestore "notificationJobs" ──► deliverNotification (trigger) ──► in-app / Resend / Telegram
notificationTick (every 5 min) ──► reminders and retries
```

The client reads and writes data only through the API; it does not use the Firestore SDK. The OpenAPI description
is served by the API at `/api/openapi.json`, with Swagger UI at `/api/docs`.

More detail: [Firebase architecture](docs/FIREBASE-ARCHITECTURE.md) · [API contract](docs/API-CONTRACT.md).

## Project structure

```
noir-barber/
├─ client/             React app (@noir/client)
│  └─ src/
│     ├─ app/          providers, routes, paths
│     ├─ components/   UI kit (buttons, forms, dialogs, tables…)
│     ├─ features/     account, admin, appointments, auth, booking, catalog, dashboard, staff
│     ├─ pages/        public pages + account/, barber/, admin/
│     ├─ i18n/         ky / ru / en dictionaries and formatting
│     └─ layouts/, lib/, services/, config/, content/, styles/, utils/, test/
├─ functions/          Cloud Functions (@noir/functions)
│  ├─ src/             Express app, routes, booking, slots, notifications, OpenAPI
│  └─ test-emulator/   API integration tests (run against the Emulator Suite)
├─ shared/             contracts, Zod schemas, booking rules (@noir/shared)
├─ rules-tests/        Firestore and Storage security-rules tests
├─ scripts/            emulators, demo seed, admin CLI, verify, bundle check, deploy, smoke test
├─ docs/               architecture, API contract, setup, deployment, QA reports, screenshots
├─ firebase.json       Hosting, Functions, emulator ports
├─ firestore.rules, firestore.indexes.json, storage.rules
└─ .firebaserc         project aliases (default: demo-noir)
```

## Getting started

### Requirements

- **Node.js ≥ 22.12** and npm 10+
- **Java 21+** for the Firestore and Storage emulators

### Install

```bash
git clone https://github.com/asanbaev01/noir-barber.git
cd noir-barber
npm install
```

> **Machine-specific paths.** The project was developed on Windows with tool data kept on drive `D:`.
> `.npmrc` sets the npm cache to `D:/noir-barber-data/npm-cache`, and the emulator scripts store their binaries and
> data in `D:/noir-barber-data` (if `D:/noir-barber-data/jdk-21` exists, it is used as `JAVA_HOME`).
> On another machine, set `NOIR_DATA_DIR` to a folder of your choice and override the npm cache with
> `npm_config_cache`, or use a Java 21 already on your `PATH` / `JAVA_HOME`.

### Run the website only

```bash
npm run dev
```

Opens the site at <http://localhost:5180>. Without a Firebase configuration, sign-in shows "not available".

## Local development with the Firebase Emulator Suite

All local work runs on the **`demo-noir`** demo project, so nothing touches a real Firebase project.

```bash
# 1. Build the functions and start the Emulator Suite (keeps data between runs)
npm run emulators

# 2. In a second terminal: reset the emulators and load demo data
npm run seed:demo

# 3. Start the site wired to the emulators
npm run dev:emulator
```

| Service      | Port | Service   | Port |
| ------------ | ---- | --------- | ---- |
| Emulator UI  | 4000 | Functions | 5001 |
| Auth         | 9099 | Storage   | 9199 |
| Firestore    | 8080 | Hosting   | 5000 |
| Emulator Hub | 4400 | Logging   | 4500 |

The demo seed creates an administrator (`admin@noir.demo`), barbers and clients (for example `aida@noir.demo`).
The demo password is a local test credential defined in `scripts/seed-demo.ts`; the seed refuses to run against
any project that is not a `demo-` project.

To create an administrator in the emulator manually:

```bash
npm run create-admin
```

See [docs/DEV-SETUP.md](docs/DEV-SETUP.md) for details.

## Environment variables

- Client variables are documented in [`client/.env.example`](client/.env.example). Copy it to `client/.env.local`
  and fill in your own values; never commit real values (`.env` and `.env.*` are ignored by Git).
- Emulator mode needs no environment file: the demo configuration is built in for `--mode emulator`.
- Builds for a real Firebase project need the Firebase web-config values (`VITE_FIREBASE_*`), described in
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Server secrets (`RESEND_API_KEY`, `TELEGRAM_BOT_TOKEN`) are stored in Google Secret Manager, not in files.

## Testing and checks

| Command                  | What it checks                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `npm run typecheck`      | TypeScript in all workspaces and scripts                                               |
| `npm run lint`           | ESLint                                                                                 |
| `npm run format:check`   | Prettier                                                                               |
| `npm test`               | unit and component tests (shared, client, functions)                                   |
| `npm run test:emulators` | emulator health check, API integration tests, security-rules tests (emulators running) |
| `npm run test:rules`     | security-rules tests only                                                              |
| `npm run build`          | production build of the client and the functions                                       |
| `npm run check:bundle`   | the production bundle contains no emulator code, demo IDs or keys                      |
| `npm run check`          | typecheck, lint, unit tests and build                                                  |
| `npm run verify`         | everything above in order, starting and stopping the Emulator Suite itself             |

The API integration tests include concurrent bookings of the same slot (exactly one wins), role checks for every
area, cancellation rules and status transitions.

## Screenshots

<p align="center">
  <img src="docs/phase-3-screenshots/10-login-1280-ky.jpg" alt="Sign-in page, Kyrgyz" width="80%" />
</p>

More screenshots of the design system and public pages: [`docs/phase-2-screenshots`](docs/phase-2-screenshots),
[`docs/phase-3-screenshots`](docs/phase-3-screenshots). Photos are from Unsplash and credited on the pages.

## Deployment

Deployment to Firebase (`deploy:dev`, `deploy:prod`) is prepared but requires your own Firebase projects, the Blaze
plan and secrets. Step-by-step instructions: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## License

[MIT](LICENSE) © 2026 asanbaev01
