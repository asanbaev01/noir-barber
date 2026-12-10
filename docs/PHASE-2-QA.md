# Phase 2 — QA record

Date: 2026-12-10. All results below come from real runs against the dev server (`http://localhost:5180`).

## Lighthouse accessibility (Lighthouse 12.8.2, headless Chrome)

First run (before fixes): 96–98. Failing audits: `color-contrast` (`text-faint` #5c5c5c, `text-muted/80` credits),
`label-content-name-mismatch` (logo link, compact language buttons), `heading-order` (empty state `h3` after `h1`).

Fixes: `muted` #898989 → #9b9b9b, `faint` #5c5c5c → #868686 (≥ 4.5:1 on every surface), credits use full `text-muted`,
logo and language-button accessible names now contain their visible text, `EmptyState`/`ErrorState` default to `h2`
with a `headingAs` prop.

Final run:

| Page                             | Mobile | Desktop |
| -------------------------------- | ------ | ------- |
| `/`                              | 100    | 100     |
| `/styleguide`                    | 100    | 100     |
| `/gallery`                       | 100    | 100     |
| `/login`                         | 100    | 100     |
| `/styleguide/dashboard/admin`    | 100    | 100     |
| `/styleguide/dashboard/customer` | 100    | 100     |
| `/styleguide/dashboard/barber`   | 100    | 100     |
| `/nope` (404)                    | 100    | 100     |

No failing audits in the final run.

## Responsive check — 360 / 768 / 1280 px

Method: each page loaded in an iframe of the exact width, scrolled to the end, then checked for page-level horizontal
scroll and for text clipped by an `overflow: hidden` ancestor (intentional horizontal scrollers excluded). 8 pages ×
3 widths × 3 languages (KY, RU, EN) = 72 combinations, plus screenshots.

Found and fixed:

- 768: footer language buttons clipped ("Eng…") → footer grid is now 2 columns at `md`, 12 at `lg`.
- 768: table names/prices wrapped, RU "Изменить" clipped → numeric cells `nowrap`, tighter `md` padding, the desktop
  table scrolls inside its frame instead of clipping.
- 768: "Styleguide" button squeezed in the dashboard banner → buttons never shrink below their content (`shrink-0`).
- 768: footer logo hairline stretched full width → logo keeps its natural width.

Final result: 72/72 with no horizontal scroll and no clipped text. Screenshots: `docs/phase-2-screenshots/14–22`.

## Code checks (final)

- `npm run typecheck` — pass
- `npx eslint .` — 0 problems
- `npx prettier --check .` — pass
- `npm test` — shared 14/14, client 45/45
- `npm run build` — pass; JS entry 459.7 kB (147.8 kB gzip), motion chunk 107.2 kB (37.5 kB gzip), CSS 76.5 kB (16.0 kB gzip)
