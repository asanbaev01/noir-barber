# NOIR — deployment (prepared, NOT executed)

Nothing in Phases 4–12 created a Firebase project, enabled billing or deployed anything. This is the checklist for
the owner when they decide to go live. Each numbered step that touches a real account needs the owner's explicit OK.

## 1. One-time project setup (owner)

1. Create two projects in the Firebase console, e.g. `noir-dev` and `noir-prod` (names must match `.firebaserc`, or update it).
2. Upgrade to **Blaze** (Cloud Functions Gen2, Scheduler and Secret Manager require it). Set a budget alert.
3. Enable: Authentication → Email/Password; Firestore (Native, location **europe-central2**); Storage (same location).
4. Register a Web app and copy its public config. Put it in `client/.env.dev` / `client/.env.production`
   (these files are not in the repo; creating them needs the owner's permission):
   `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
   `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`. These are public identifiers, not secrets.
5. Authentication → Settings → Authorized domains: add the production domain.
6. `firebase login` on the deploying machine (no service-account JSON files, ever).

## 2. Secrets and parameters

```powershell
npm run firebase -- functions:secrets:set RESEND_API_KEY --project prod
npm run firebase -- functions:secrets:set TELEGRAM_BOT_TOKEN --project prod
```

Both secrets are declared by the functions, so the CLI requires them to exist at deploy time. If a channel is not
used yet, store any non-empty placeholder and replace it later (the job will then fail and show the error in Admin → Notifications). `NOTIFY_EMAIL_FROM` and `PUBLIC_SITE_URL` are prompted by the
CLI on first deploy and stored in `functions/.env.<project>`. Telegram chat ids are set in Admin → Settings.

## 3. Deploy

```powershell
npm run deploy:dev
```

`scripts/deploy.mjs` runs `npm run verify` (typecheck, lint, format, unit tests, Emulator Suite tests, build, bundle
check), builds the client with the target's mode, checks that the bundle contains the target project id and no
emulator code or keys, asks you to type the project id, then deploys `functions, firestore (rules + indexes),
storage, hosting` and runs `scripts/smoke.ts` against `https://<project>.web.app`. Production is the same with
`npm run deploy:prod`. There is no CI deploy and no GitHub Actions (owner's decision).

## 4. After the first deploy

1. Create the first admin: `$env:NOIR_TARGET_PROJECT='noir-prod'; npm run create-admin` (uses your `gcloud`/Firebase login).
2. In Admin: settings (address, hours, booking rules), categories, services, barbers (+ "Create sign-in" for each
   barber — the one-time password link is shown once), gallery uploads.
3. Do **not** run `npm run seed:demo` against a real project — it refuses non-`demo-` projects by design.

## 5. Rollback

Hosting: Firebase console → Hosting → release history → Roll back. Functions: redeploy the previous git revision
with `npm run deploy:prod`. Firestore data is not touched by deploys; enable scheduled backups (PITR/exports) in production.
