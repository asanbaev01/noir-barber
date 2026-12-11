# NOIR — Phases 4–12 report (2026-12-11)

**Status: implemented and verified locally on the `demo-noir` Emulator Suite.** Every check in `npm run verify` passes,
including the API integration and security-rules suites. All three dashboards were walked through in a browser with
seeded demo data. Nothing is committed, pushed or deployed, and no real Firebase project exists yet, so production
behaviour (real e-mail/Telegram delivery, real indexes, Lighthouse on the hosted site) is **not** verified.

## Phases

| Phase                 | State | Notes                                                                                                                                                                                                                             |
| --------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4 Firebase foundation | done  | Functions (Express API), rules, indexes, Hosting, emulator scripts, seed, bundle guard                                                                                                                                            |
| 5 Auth & roles        | done  | Firebase Auth (sessionStorage), custom claims, register/login/reset, guarded `/account`, `/barber`, `/admin`                                                                                                                      |
| 6 Booking engine      | done  | Server-validated slots, slot-lock transaction (no double booking), confirmation screen, .ics export                                                                                                                               |
| 7 Customer dashboard  | done  | Overview, upcoming, history, details + cancel (window), reviews, favourites, profile, password reset                                                                                                                              |
| 8 Barber dashboard    | done  | Today, upcoming, week calendar, own hours, blocked time, status actions, own clients, stats, profile                                                                                                                              |
| 9 Admin               | done  | Overview, analytics (charts + table view), appointments, barbers (+ staff sign-in), customers (disable), services, categories, schedules, blocked time, reviews moderation, gallery upload (Storage), notifications log, settings |
| 10 Notifications      | done  | Outbox → trigger, 24 h / 2 h reminders, retries with backoff, in-app bell, Resend e-mail, Telegram, admin retry                                                                                                                   |
| 11 QA                 | done  | locally, see "Tests"; production checks wait for a real project                                                                                                                                                                   |
| 12 Docs               | done  | API-CONTRACT, FIREBASE-ARCHITECTURE, DEV-SETUP, DEPLOYMENT (deploy prepared, not run)                                                                                                                                             |

## Tests

`npm run verify` — **all steps pass** (last run 2026-12-11):

| Step                                                                                                              | Result             |
| ----------------------------------------------------------------------------------------------------------------- | ------------------ |
| typecheck (shared, client, functions, scripts)                                                                    | pass               |
| ESLint, Prettier                                                                                                  | pass               |
| Unit/component tests: shared 24, client 91, functions 13                                                          | **128 / 128 pass** |
| Emulator Suite check (hub, Auth, Firestore rules, Storage, Functions `/api/health`, Hosting rewrite/SPA/cache)    | pass (9 checks)    |
| API integration on emulators (catalog, booking incl. 6-way concurrent booking, auth/roles, customer/barber/admin) | **41 / 41 pass**   |
| Firestore + Storage security-rules tests                                                                          | **16 / 16 pass**   |
| Production build + bundle checks (no emulator code, demo id or keys)                                              | pass               |
| `npm audit --omit=dev`                                                                                            | 0 vulnerabilities  |

Browser pass on the emulators with `npm run seed:demo` data (site in emulator mode):

- **Customer** (aida): sign-in → `/account`; overview counters; booked "any barber" 15 Dec 14:00 (sent as 08:00 UTC);
  success screen; details page; cancel with confirmation; in-app notifications "booked" and "cancelled" arrived in the bell.
- **Barber** (aibek): today, upcoming, week calendar, confirm a pending booking (status changed), working hours, blocked
  time, own clients, stats (revenue 3 700 сом, rating 5.0).
- **Admin**: overview, analytics (chart + numbers), appointments with filters, services edit (price 1 500 → 1 600, visible
  on the public `/services`), customers, reviews, notifications log (email/telegram jobs "skipped: not_configured" as
  designed), settings save.
- Languages: ky (default), ru, en switched live. No console errors on any page.
- Responsive: all admin pages at 375 px and 768 px have no horizontal overflow; tables turn into cards on mobile.

Not done: Lighthouse (meaningful only on the hosted build), screen-reader pass with real assistive technology.

## Fixed during this stage

- The production bundle contained Firestore emulator code: the client initialised the Firestore and Functions SDKs
  it never used. The client now loads only Auth and Storage (Firebase chunk 394 kB → 113 kB).
- Notification secrets were read from `process.env` but not declared on the functions, so in production e-mail and
  Telegram would never have worked. They are now `defineSecret` values declared on `api`, the trigger and the scheduler.
- Flaky client tests under load: longer async timeouts (`asyncUtilTimeout` 5 s, `testTimeout` 20 s).
- `test:emulators` did not start (vitest 5 has no `--setupFiles` CLI flag): moved to `functions/vitest.emulator.config.ts`.
- Two integration tests had wrong expectations (booking into blocked time returns 409 `SLOT_TAKEN`, not 400; one test
  hit the 3-active-bookings limit). The server behaviour was correct; the tests were fixed.
- Confirmation dialog: buttons overflowed in Kyrgyz, and "Cancel" next to "Cancel booking" was ambiguous — the safe
  button now says "Back" in destructive confirmations and the footer wraps.
- Weekday names in working-hours editors were Russian in the Kyrgyz UI (Chromium has no Kyrgyz date data): now use the
  project's Kyrgyz formatter.
- Barber week calendar was squeezed into 7 narrow columns on tablets: now 2 / 4 / 7 columns by width.
- Admin booking-rules fields were misaligned when a label wrapped.

## Known remaining issues

- Production is unverified: real Firestore indexes, Resend/Telegram delivery, scheduled reminders on Cloud Scheduler.
- Main JS chunk is 572 kB (179 kB gzip): React, router, TanStack Query, motion and all three dictionaries. Lazy-loading
  dictionaries per language is a possible improvement.
- Rate limiting is in memory per function instance (approved trade-off; not a global limit).
- `client/.env.example` still mentions Cloudinary and lacks `VITE_FIREBASE_*` (env files need the owner's permission).
- The emulator prints a warning about unreadable secrets; an empty `functions/.secret.local` would silence it (env-type file → permission).
- Appointments keep the price at booking time (by design): changing a service price does not change existing bookings.

## Done with the owner's permission

- Portable Temurin JDK 21.0.13.1 (zip, SHA-256 verified against Adoptium) unpacked to `D:\noir-barber-data\jdk-21`;
  no system install, PATH and registry untouched. `scripts/firebase.mjs` points `JAVA_HOME` at it.

## Needs the owner's permission

1. Updating `client/.env.example` (and creating `.env.dev` / `.env.production` with real web config later).
2. Creating real Firebase projects, Blaze billing, secrets, and any deploy (`docs/DEPLOYMENT.md`).
3. Git commit/push.

## Run locally

```powershell
npm run verify         # everything: types, lint, tests, Emulator Suite, build, bundle checks
npm run dev            # site only, http://localhost:5180
npm run emulators      # Emulator Suite on demo-noir (uses D:\noir-barber-data\jdk-21)
npm run seed:demo      # demo data into the emulators (accounts listed in the output)
npm run dev:emulator   # site wired to the emulators
```
