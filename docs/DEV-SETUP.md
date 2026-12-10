# NOIR — local development setup

## Location

C: has too little free space for dependencies and Playwright browsers, so the project physically lives on **D:\noir-barber**.
`C:\montazh\noir-barber` is a directory junction to it. Both paths open the same files.

- npm cache: `D:/noir-barber-data/npm-cache` (set in `.npmrc`)
- Start Vite from the **real path** (`D:\noir-barber\client`). Started through the junction, Vite resolves `/@fs/D:/…` font URLs incorrectly and fonts fail to load.

## Requirements

- Node 22.14+ (jsdom is pinned to 29.1.1 because 31 needs Node ≥ 22.22)
- npm 10+

## Commands (run in `D:\noir-barber`)

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `npm install`       | install all workspaces            |
| `npm run dev`       | frontend at http://localhost:5180 |
| `npm run typecheck` | `tsc` for shared + client         |
| `npm run lint`      | ESLint (flat config)              |
| `npm test`          | Vitest for shared + client        |
| `npm run build`     | production build to `client/dist` |
| `npm run check`     | typecheck + lint + test           |

The styleguide (`/styleguide`, `/styleguide/dashboard/:role`) is only routed in dev,
or when `VITE_ENABLE_STYLEGUIDE=true`.

## Environment

Copy `client/.env.example` to `client/.env.local` if you need to override anything. No secrets live in the frontend.
`VITE_CLOUDINARY_CLOUD_NAME` stays empty until a real Cloudinary account is connected (Phase 4+); until then, images are served from Unsplash with credits.
