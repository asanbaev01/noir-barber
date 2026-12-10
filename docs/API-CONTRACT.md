# NOIR — public API contract used by the Phase 3 frontend

The Phase 3 site calls these endpoints through `client/src/services/http.ts` (base `/api`, Vite proxy → `localhost:5001`).
The response types are defined once in `shared/src/contracts.ts` and imported by both sides; Phase 4 implements them on the server.
Until then every request fails, and the UI shows an honest "Data temporarily unavailable" state with a retry button.

## Conventions

| Topic          | Rule                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| List responses | `{ data: T[], meta: { page, limit, total, pages } }` (`Paginated<T>`)                                                                 |
| Errors         | `{ error: { code, message, details? } }` (`ApiErrorBody`); a non-JSON 5xx/404 is treated by the client as `SERVICE_UNAVAILABLE`       |
| Localised text | `LocalizedText = { ky, ru, en }`; the client picks the language (fallback ky → ru → en)                                               |
| Language       | The client sends `Accept-Language: ky \| ru \| en` (used for e-mails and error messages)                                              |
| Images         | `MediaAsset`: `{ provider: 'unsplash', photoPath }` or `{ provider: 'cloudinary', publicId }` plus `width`, `height`, `alt`, `credit` |
| Money          | `price` is an integer in the currency's main unit (`currency: 'KGS'`); prices are always computed on the server                       |
| Times          | Instants are ISO-8601 UTC; calendar days are `YYYY-MM-DD` in the business timezone (`settings.timezone`)                              |

## Endpoints

| Method & path                       | Query                                                        | Response                                                                                                                                | Used by                                        |
| ----------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `GET /categories`                   | —                                                            | `CategoryDTO[]` (ordered by `order`)                                                                                                    | Services filter                                |
| `GET /services`                     | `limit`, `page`, `category` (slug), `featured` (bool)        | `Paginated<ServiceDTO>` (active services only)                                                                                          | Home, Services, Barber details, Booking step 1 |
| `GET /barbers`                      | `limit`, `page`                                              | `Paginated<BarberDTO>` (active barbers only)                                                                                            | Home, Barbers, Reviews filter, Booking step 2  |
| `GET /barbers/:slug`                | —                                                            | `BarberDTO`, or 404 `{ error: { code: 'NOT_FOUND' } }`                                                                                  | Barber details                                 |
| `GET /gallery`                      | `limit`, `page`, `barber` (slug)                             | `Paginated<GalleryItemDTO>`                                                                                                             | Home, Gallery, Barber details                  |
| `GET /reviews`                      | `limit`, `page`, `barber` (slug)                             | `Paginated<ReviewDTO>` (approved reviews only; `authorName` is a display name such as "Aibek T.", never an e-mail or phone number)      | Home, Reviews, Barber details                  |
| `GET /reviews/summary`              | `barber` (slug, optional)                                    | `ReviewSummaryDTO` `{ average, count, distribution[5] }`                                                                                | Reviews                                        |
| `GET /settings/public`              | —                                                            | `PublicSettingsDTO` (name, address, phone, e-mail, map URL, socials, working hours, timezone, booking rules)                            | Home, Contact, Footer data, Booking dates      |
| `GET /appointments/available-slots` | `barberId` (id or `any`), `serviceId`, `date` (`YYYY-MM-DD`) | `AvailableSlotsDTO` `{ date, reason, slots: TimeSlotDTO[] }`; `reason` is `day_off`, `fully_booked`, `outside_booking_window` or `null` | Booking step 3                                 |
| `POST /auth/login`                  | body `{ email, password }`                                   | `AuthResponseDTO` `{ user, accessToken }` (+ httpOnly refresh cookie); errors `INVALID_CREDENTIALS`, `RATE_LIMITED`, `VALIDATION_ERROR` | Login                                          |
| `POST /auth/register`               | body `{ name, email, phone, password }`                      | `AuthResponseDTO`; errors `EMAIL_TAKEN`, `VALIDATION_ERROR` (`details: [{ path, message }]`)                                            | Register                                       |

### Additions beyond the Master Prompt's endpoint list

These were needed to show real data without hard-coding anything. Phase 4 must implement them as well:

- `GET /categories`. The Services filter needs the category names in three languages and their order.
- `GET /gallery`. A public read endpoint for the gallery that admins manage.
- `GET /reviews/summary`. The average and distribution are computed on the server, never in the browser.
- `GET /settings/public`. Only the public part of the business settings, never secrets or internal fields.
- `barberId=any` on the available-slots endpoint, for the "Any available barber" option in the booking flow.

### Security notes for Phase 4

- `POST /appointments` (Phase 6) receives only `serviceId`, `barberId` (or `any`), `start` and `notes`. Price, duration, status and user ID always come from the server.
- `POST /auth/register` always creates a `customer`. There is no public way to create a barber or an admin.
- Public DTOs must never include password hashes, refresh tokens, internal notes or customer contact details.
