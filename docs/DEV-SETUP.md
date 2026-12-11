# NOIR — local development setup

## Location

C: has too little free space, so the project physically lives on **D:\noir-barber**
(`C:\montazh\noir-barber` is a junction to it). Start Vite from the real `D:` path, otherwise font URLs break.

- npm cache: `D:/noir-barber-data/npm-cache` (`.npmrc`)
- Emulator binaries and data: `D:/noir-barber-data/firebase-emulators`, `D:/noir-barber-data/emulator`

## Requirements

- Node 22.14+ (22.15+ removes the `@opentelemetry` engine warnings), npm 10+
- **Java 21+ for the Firestore and Storage emulators.** A portable Temurin JDK 21 is unpacked in
  `D:\noir-barber-data\jdk-21` (no system install); `scripts/firebase.mjs` sets `JAVA_HOME` to it automatically.

## Commands (run in `D:\noir-barber`)

| Command                               | What it does                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm install`                         | install all workspaces (shared, client, functions)                                                          |
| `npm run dev`                         | site at http://localhost:5180 (no Firebase config → sign-in shows "not available")                          |
| `npm run emulators`                   | build functions, start the Emulator Suite on `demo-noir` (data kept in D:/noir-barber-data/emulator)        |
| `npm run seed:demo`                   | reset the emulators and load demo data (`isDemo: true`), incl. accounts `admin@noir.demo`, barbers, clients |
| `npm run dev:emulator`                | site at :5180 wired to the emulators (Auth, Storage, `/api` → Functions emulator)                           |
| `npm run create-admin`                | create an admin in the emulator (or a real project with `NOIR_TARGET_PROJECT`, needs permission)            |
| `npm run typecheck` / `lint` / `test` | TypeScript, ESLint, unit tests (shared, client, functions)                                                  |
| `npm run test:emulators`              | API integration tests + security-rules tests (needs the emulators, i.e. Java 21)                            |
| `npm run build`                       | production build (`client/dist`, `functions/lib`)                                                           |
| `npm run check:bundle`                | the production bundle contains no emulator code, demo ids or keys                                           |
| `npm run verify`                      | everything above in order, including the Emulator Suite run                                                 |

The demo seed password is a local test credential defined in `scripts/seed-demo.ts` (emulator only).

## Environment

Env files were not changed in Phases 4–12 (owner's rule). Emulator mode needs no env at all (the demo config is
built in for `--mode emulator`). Real dev/prod builds need `VITE_FIREBASE_*` web-config values — see DEPLOYMENT.md.
