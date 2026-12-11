# NOIR — API contract (Phases 4–10, Firebase)

The API is an Express 5 app running as the Cloud Function `api` (Gen2, `europe-central2`). Firebase Hosting rewrites
`/api/**` to it, so the site and the API share one origin. In development Vite proxies `/api` to the Functions emulator.
Request and response types live once in `shared/` (`contracts.ts` for responses, `schemas/*` for zod request bodies)
and are imported by both sides. The live, machine-readable contract is served at **`GET /api/openapi.json`**
(Swagger UI at `/api/docs`); `functions/src/openapi.test.ts` fails if a route is served but not documented, or the reverse.

## Conventions

| Topic          | Rule                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth           | `Authorization: Bearer <Firebase ID token>`. The server calls `verifyIdToken(token, checkRevoked=true)`; the role comes from custom claims.                                                                                                                                                                                                                                                  |
| Roles          | `customer` (self-registration), `barber` (created by an admin, linked to one barber via `barberId`), `admin` (only via `npm run create-admin`).                                                                                                                                                                                                                                              |
| List responses | `{ data: T[], meta: { page, limit, total, pages } }` (`Paginated<T>`)                                                                                                                                                                                                                                                                                                                        |
| Errors         | `{ error: { code, message, details? } }`. Codes include `VALIDATION_ERROR`, `UNAUTHENTICATED`, `TOKEN_REVOKED`, `ACCOUNT_DISABLED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, `SLOT_TAKEN`, `INVALID_SLOT`, `PHONE_REQUIRED`, `TOO_MANY_BOOKINGS`, `CANCELLATION_WINDOW`, `NOT_STARTED`, `INVALID_TRANSITION`, `BOOKING_CONFLICT`, `SLUG_TAKEN`, `IN_USE`, `MEDIA_NOT_FOUND`, `EMAIL_TAKEN`. |
| Bodies         | Every request body is validated by a `.strict()` zod schema: unknown fields (e.g. `role`, `price`, `status`, `userId`) are rejected.                                                                                                                                                                                                                                                         |
| Localised text | `LocalizedText = { ky, ru, en }`                                                                                                                                                                                                                                                                                                                                                             |
| Images         | `MediaAsset`: `unsplash` (`photoPath`) or `firebase` (`path` under `public/`, `url` built by the server). Inputs never carry a URL.                                                                                                                                                                                                                                                          |
| Money          | Integers in the main currency unit. Prices are copied from the service on the server at booking time (snapshot).                                                                                                                                                                                                                                                                             |
| Times          | Instants are ISO-8601 UTC; calendar days are `YYYY-MM-DD` in the business timezone (`settings.timezone`, default `Asia/Bishkek`).                                                                                                                                                                                                                                                            |
| Caching        | Personal responses are `Cache-Control: private, no-store`.                                                                                                                                                                                                                                                                                                                                   |
| Rate limits    | Registration 10 / 15 min per IP; booking 20 / 10 min per user; reviews 20 / hour per user (in-memory per function instance).                                                                                                                                                                                                                                                                 |

## Changes to the Phase 3 contract (approved with the Firebase plan)

- `POST /auth/login` is gone: sign-in happens in the browser with the Firebase Auth SDK (session in `sessionStorage`).
- `AuthResponseDTO` is `{ user }` (no `accessToken`, no refresh cookie); `AuthUserDTO` gained `barberId`.
- `MediaAsset` gained the `firebase` variant. The `cloudinary` variant stays only for type compatibility.
- New endpoints for Phases 5–10 below. Nothing that existed was removed except `/auth/login`.

## Endpoints

`Auth` = needs a Bearer token (the role is checked on the server; see the path prefix).

| Method & path                                              | Auth | Purpose                                                                     |
| ---------------------------------------------------------- | ---- | --------------------------------------------------------------------------- |
| `GET /api/health`                                          | —    | Liveness and Firestore connectivity                                         |
| `GET /api/categories`                                      | —    | Active categories, ordered                                                  |
| `GET /api/services`                                        | —    | Active services                                                             |
| `GET /api/barbers`                                         | —    | Active barbers                                                              |
| `GET /api/barbers/{slug}`                                  | —    | One active barber                                                           |
| `GET /api/gallery`                                         | —    | Published gallery items                                                     |
| `GET /api/reviews`                                         | —    | Approved reviews, newest first                                              |
| `GET /api/reviews/summary`                                 | —    | Average and distribution of approved reviews                                |
| `GET /api/settings/public`                                 | —    | Public business settings                                                    |
| `GET /api/appointments/available-slots`                    | —    | Time slots for a service, barber (or "any") and day                         |
| `POST /api/auth/register`                                  | —    | Create a customer account (then sign in with the Firebase Auth SDK)         |
| `GET /api/me`                                              | yes  | The signed-in user                                                          |
| `PATCH /api/me`                                            | yes  | Update own name and phone                                                   |
| `POST /api/appointments`                                   | yes  | Book an appointment (slot locks in a transaction; 409 SLOT_TAKEN on a race) |
| `GET /api/me/appointments`                                 | yes  | Own appointments                                                            |
| `GET /api/me/appointments/{id}`                            | yes  | One own appointment                                                         |
| `POST /api/me/appointments/{id}/cancel`                    | yes  | Cancel own booking (outside the cancellation window)                        |
| `POST /api/me/appointments/{id}/review`                    | yes  | Review a completed visit (moderated)                                        |
| `GET /api/me/reviews`                                      | yes  | Own reviews and their moderation status                                     |
| `GET /api/me/favorites`                                    | yes  | Favourite barbers                                                           |
| `PUT /api/me/favorites/{barberId}`                         | yes  | Add a favourite barber                                                      |
| `DELETE /api/me/favorites/{barberId}`                      | yes  | Remove a favourite barber                                                   |
| `GET /api/me/notifications`                                | yes  | Latest in-app notifications                                                 |
| `POST /api/me/notifications/read`                          | yes  | Mark all notifications read                                                 |
| `GET /api/barber/profile`                                  | yes  | Own barber profile                                                          |
| `GET /api/barber/appointments`                             | yes  | Own appointments in a date range (with customer contact)                    |
| `POST /api/barber/appointments/{id}/status`                | yes  | Confirm, complete, mark no-show or cancel an own appointment                |
| `GET /api/barber/working-hours`                            | yes  | Own weekly working hours                                                    |
| `PUT /api/barber/working-hours`                            | yes  | Replace own weekly working hours                                            |
| `GET /api/barber/blocked-times`                            | yes  | Own blocked time                                                            |
| `POST /api/barber/blocked-times`                           | yes  | Block time (refused if it overlaps bookings)                                |
| `DELETE /api/barber/blocked-times/{id}`                    | yes  | Remove own blocked time                                                     |
| `GET /api/barber/stats`                                    | yes  | Own statistics for a date range                                             |
| `GET /api/barber/customers`                                | yes  | Customers of this chair (name and phone only)                               |
| `GET /api/admin/appointments`                              | yes  | All appointments in a date range                                            |
| `GET /api/admin/appointments/{id}`                         | yes  | One appointment                                                             |
| `POST /api/admin/appointments/{id}/status`                 | yes  | Change status (any valid transition)                                        |
| `GET /api/admin/customers`                                 | yes  | Customers with visit counts                                                 |
| `POST /api/admin/customers/{id}/disabled`                  | yes  | Disable or enable a customer account                                        |
| `POST /api/admin/barbers/{id}/account`                     | yes  | Create the staff account of a barber (returns a one-time setup link)        |
| `GET /api/admin/barbers/{id}/working-hours`                | yes  | Working hours of a barber                                                   |
| `PUT /api/admin/barbers/{id}/working-hours`                | yes  | Replace working hours of a barber                                           |
| `GET /api/admin/barbers/{id}/blocked-times`                | yes  | Blocked time of a barber                                                    |
| `POST /api/admin/barbers/{id}/blocked-times`               | yes  | Block time for a barber                                                     |
| `DELETE /api/admin/barbers/{id}/blocked-times/{blockedId}` | yes  | Remove blocked time                                                         |
| `GET /api/admin/barbers/{id}/stats`                        | yes  | Statistics of a barber                                                      |
| `GET /api/admin/reviews`                                   | yes  | Reviews by moderation status                                                |
| `PATCH /api/admin/reviews/{id}`                            | yes  | Approve or reject a review (recomputes the barber rating)                   |
| `GET /api/admin/notifications`                             | yes  | Notification delivery log and channel status                                |
| `POST /api/admin/notifications/{id}/retry`                 | yes  | Retry a failed or skipped delivery                                          |
| `POST /api/admin/notifications/tick`                       | yes  | Run reminders and retries now                                               |
| `GET /api/admin/settings/private`                          | yes  | Private settings (Telegram chat ids)                                        |
| `PUT /api/admin/settings/private`                          | yes  | Replace private settings                                                    |
| `GET /api/admin/analytics`                                 | yes  | Revenue and appointment analytics for a date range                          |
| `GET /api/admin/categories`                                | yes  | List all categories (including inactive)                                    |
| `POST /api/admin/categories`                               | yes  | Create a categorie                                                          |
| `GET /api/admin/categories/{id}`                           | yes  | Get one categorie                                                           |
| `PUT /api/admin/categories/{id}`                           | yes  | Replace the editable fields                                                 |
| `DELETE /api/admin/categories/{id}`                        | yes  | Delete (refused while still referenced)                                     |
| `GET /api/admin/services`                                  | yes  | List all services (including inactive)                                      |
| `POST /api/admin/services`                                 | yes  | Create a service                                                            |
| `GET /api/admin/services/{id}`                             | yes  | Get one service                                                             |
| `PUT /api/admin/services/{id}`                             | yes  | Replace the editable fields                                                 |
| `DELETE /api/admin/services/{id}`                          | yes  | Delete (refused while still referenced)                                     |
| `GET /api/admin/barbers`                                   | yes  | List all barbers (including inactive)                                       |
| `POST /api/admin/barbers`                                  | yes  | Create a barber                                                             |
| `GET /api/admin/barbers/{id}`                              | yes  | Get one barber                                                              |
| `PUT /api/admin/barbers/{id}`                              | yes  | Replace the editable fields                                                 |
| `DELETE /api/admin/barbers/{id}`                           | yes  | Delete (refused while still referenced)                                     |
| `GET /api/admin/gallery`                                   | yes  | List all gallery items (including inactive)                                 |
| `POST /api/admin/gallery`                                  | yes  | Create a gallery item                                                       |
| `GET /api/admin/gallery/{id}`                              | yes  | Get one gallery item                                                        |
| `PUT /api/admin/gallery/{id}`                              | yes  | Replace the editable fields                                                 |
| `DELETE /api/admin/gallery/{id}`                           | yes  | Delete (refused while still referenced)                                     |
| `GET /api/admin/settings`                                  | yes  | Business settings                                                           |
| `PUT /api/admin/settings`                                  | yes  | Replace business settings                                                   |

Prefix rules: `/api/me/*` and `POST /api/appointments` — the signed-in user (booking: customers only);
`/api/barber/*` — role `barber`, always the barber's own chair (`barberId` claim); `/api/admin/*` — role `admin`.

## Booking guarantees

- `POST /api/appointments` accepts only `{ serviceId, barberId | "any", start, notes? }`. Duration, price, end time,
  status and customer come from the server.
- `start` must be one of the slots the availability endpoint would offer right now (working hours, blocked time,
  lead time, booking window, existing bookings).
- Double booking is impossible: inside one Firestore transaction the server reads and creates one lock document per
  5-minute cell of the visit (`slotLocks/{barberId}_{cell}`). Two overlapping bookings always share a cell, so one
  transaction loses and gets `409 SLOT_TAKEN`. Cancelling or a no-show deletes the locks. The emulator test books the
  same slot from 6 clients at once and asserts exactly one `201`.
- Status machine (`shared/src/booking.ts`): `pending → confirmed → completed | no_show`, `pending|confirmed → cancelled`.
  Customers may only cancel, and only before `cancellationWindowHours`; `completed`/`no_show` only after the start.
