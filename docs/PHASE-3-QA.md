# Phase 3 — QA record

Date: 2026-12-10. Every result below comes from a real run against the dev server (`http://localhost:5180`), with no API server running.

## Automated checks

| Check  | Command                  | Result                               |
| ------ | ------------------------ | ------------------------------------ |
| Types  | `npm run typecheck`      | 0 errors (shared + client)           |
| Lint   | `npx eslint .`           | 0 problems                           |
| Format | `npx prettier --check .` | all files formatted                  |
| Tests  | `npm test`               | shared 18/18, client 74/74 (8 files) |
| Build  | `npm run build`          | success                              |

New tests:

- `features/booking/url.test.ts`. Booking URL state: hostile values are dropped, steps are derived from what is missing, and an earlier change resets later steps.
- `features/auth/api.test.ts`. `safeNext` blocks open redirects, and API errors map to the right messages.
- `pages/pages.test.tsx`:
  - With the API down, there is no invented data and the "unavailable" state appears with a retry button.
  - The login form really calls `/api/auth/login`.
  - Register validates on the client before sending anything.
  - With fixture responses, services render with price and duration.
  - The booking step 2 lists only barbers who perform the chosen service.
- `shared/src/schemas/auth.test.ts`. Login and register schemas.

## Lighthouse (12.8.2, headless Chrome): accessibility / best practices / SEO

First run: accessibility 93–100, SEO 91–92. Real failures, all fixed:

- `definition-list` / `dlitem` on `/book`: the summary `<dl>` had wrapper `<div>`s around `dt`/`dd`.
- `color-contrast` on `/`: the decorative numbers 01–04 used `text-gold/50`, which is 2.85:1; now `text-gold-deep`.
- `heading-order` on `/reviews`: the unavailable-state heading in the sidebar was `h3` before the first `h2`.
- `robots-txt` on every page: there was no robots.txt, so the dev server returned the HTML page; added `client/public/robots.txt`.

Final run, all 11 pages (accessibility / best practices / SEO):

| Page             | Mobile          | Desktop         |
| ---------------- | --------------- | --------------- |
| `/`              | 100 / 96 / 100  | 100 / 96 / 100  |
| `/services`      | 100 / 96 / 100  | 100 / 96 / 100  |
| `/barbers`       | 100 / 96 / 100  | 100 / 96 / 100  |
| `/barbers/:slug` | 100 / 96 / 100  | 100 / 96 / 100  |
| `/gallery`       | 100 / 96 / 100  | 100 / 96 / 100  |
| `/about`         | 100 / 100 / 100 | 100 / 100 / 100 |
| `/reviews`       | 100 / 96 / 100  | 100 / 96 / 100  |
| `/contact`       | 100 / 96 / 100  | 100 / 96 / 100  |
| `/book`          | 100 / 96 / 100  | 100 / 96 / 100  |
| `/login`         | 100 / 100 / 100 | 100 / 100 / 100 |
| `/register`      | 100 / 100 / 100 | 100 / 100 / 100 |

The only remaining failure is `errors-in-console` (best practices 96). It comes from the browser's own network messages about the `/api/*` requests returning 502, because there is no API server in this phase. Pages that make no API request (about, login, register) score 100. It goes away in Phase 4, when the API exists.
Reports: `D:/noir-barber-data/lighthouse/p3/final-*.json`.

## Responsive check: 12 URLs × 360 / 768 / 1280 px × KY / RU / EN = 108 combinations

The detector runs in headless Chrome after scrolling through each page so every reveal animation has played. It reports:

- horizontal page scroll;
- any visible, non-decorative text that lies outside the viewport or is cut off by an `overflow: hidden` ancestor.

First run: one real defect. At 360 px the "Why NOIR" column grew to 342 px inside a 320 px track, because the photo's min-content width pushed the grid track wider. Fixed with `min-w-0` on the grid columns and `w-full` on the photo.

Final run: **108/108 clean**.

## Screenshots

`docs/phase-3-screenshots/01–27`: every page at 1280 px (KY), key pages at 768 and 360 px, plus RU and EN versions and the auth error and validation states.
Because there is no backend yet, data blocks show the honest "Data temporarily unavailable" state.
