# NOIR — Firebase architecture (approved Phase 4 plan, implemented in Phases 4–10)

```
Browser (React SPA, Firebase Hosting)
  ├─ Firebase Auth SDK  ── sign-in / registration / password reset, ID tokens (sessionStorage persistence)
  ├─ Firebase Storage SDK ─ admin-only image uploads to public/{gallery|barbers|services}/…
  └─ fetch /api/**  ──────► Hosting rewrite ──► Cloud Function `api` (Gen2, europe-central2, Express 5)
                                                   ├─ verifyIdToken(checkRevoked) + custom claims {role, barberId}
                                                   ├─ zod validation (shared/schemas), rate limits, audit log
                                                   └─ Firestore (Admin SDK) ── transactions for bookings
Firestore trigger  notificationJobs/{id} created ──► `deliverNotification` (in-app / e-mail via Resend / Telegram)
Cloud Scheduler    every 5 min                     ──► `notificationTick` (24 h and 2 h reminders, retries with backoff)
```

The browser never reads or writes Firestore directly: every read and write goes through the API, and
`firestore.rules` additionally deny all client writes (`allow write: if false`) and limit reads to public
catalogue data plus a user's own documents. The Firestore and Functions client SDKs are therefore not shipped.

## Collections

| Collection                                     | Written by                     | Notes                                                                         |
| ---------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `settings/public`, `settings/private`          | admin API                      | public business info / Telegram chat ids (admin read only)                    |
| `categories`, `services`, `barbers`, `gallery` | admin API                      | `slugs/{collection}_{slug}` keeps slugs unique (transaction)                  |
| `users/{uid}`                                  | register, `/me`, admin         | profile, role mirror, `favoriteBarberIds`                                     |
| `appointments`                                 | booking API                    | snapshots of service (price), customer and barber; `statusHistory`; `lockIds` |
| `slotLocks/{barberId}_{cell}`                  | booking API                    | one doc per 5-minute cell; the double-booking guard                           |
| `workingHours/{barberId}`, `blockedTimes`      | barber / admin API             | per-chair hours, time off                                                     |
| `reviews`                                      | customer API, admin moderation | rating aggregates recomputed with `count()`/`sum()`                           |
| `notificationJobs`, `notifications`            | API + trigger                  | outbox jobs; in-app inbox per user                                            |
| `auditLog`                                     | API                            | every admin/staff write                                                       |

Indexes: `firestore.indexes.json` (33 composite indexes). Rules tests: `rules-tests/` (guest/customer/barber/admin matrix).

## Roles

- Custom claims are the source of truth: `{ role: 'customer' }` on registration; `{ role: 'barber', barberId }` when an
  admin creates a staff sign-in; `{ role: 'admin' }` only through `npm run create-admin` (CLI, hidden password prompt).
- Disabling a customer disables the Auth user and revokes refresh tokens; `verifyIdToken(…, true)` rejects old tokens.

## Secrets and parameters

| Name                 | Kind                            | Used for               |
| -------------------- | ------------------------------- | ---------------------- |
| `RESEND_API_KEY`     | Secret Manager (`defineSecret`) | e-mail notifications   |
| `TELEGRAM_BOT_TOKEN` | Secret Manager (`defineSecret`) | Telegram notifications |
| `NOTIFY_EMAIL_FROM`  | param (`defineString`)          | sender address         |
| `PUBLIC_SITE_URL`    | param (`defineString`)          | links in e-mails       |

Missing values never break bookings: the job is marked `skipped: not_configured`, visible in Admin → Notifications.
No service-account key file is used anywhere (ADC / `firebase login`).

## Local emulators (project `demo-noir`, no real resources)

Auth 9099 · Firestore 8080 · Functions 5001 · Storage 9199 · Hosting 5000 · UI 4000.
The Firestore and Storage emulators require **Java 21+**; see DEV-SETUP.md.
