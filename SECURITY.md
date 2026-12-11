# Security Policy

## Project status

NOIR — Premium Barber Club is under active development. **The project has not yet undergone a full independent
security audit**, and it is **not recommended for production use without an additional security review** by the
people who deploy it.

Security work done so far is limited to the project's own measures: server-side authorization with Firebase Auth
custom claims, Firestore and Storage security rules with an automated test suite, API integration tests run on the
Firebase Emulator Suite, and a build check that keeps emulator code and demo identifiers out of the production
bundle. These measures reduce risk but do not replace an independent review.

## Supported versions

The project has no tagged releases yet. Security fixes are made only on the latest state of the `main` branch.

| Version                                   | Supported |
| ----------------------------------------- | --------- |
| Latest commit on `main` (currently 0.4.x) | Yes       |
| Older commits, forks and modified copies  | No        |

If you run your own copy, update it from `main` before reporting, and check whether the problem still exists there.

## Bug or security vulnerability?

A **regular bug** makes the application behave incorrectly without giving anyone more access or data than they
should have. Examples: a layout breaks on a small screen, a translation is missing, a page shows the wrong date
format, a form shows an unclear error. Please report regular bugs as public
[GitHub Issues](https://github.com/asanbaev01/noir-barber/issues).

A **security vulnerability** lets someone break the guarantees the system is supposed to enforce. Examples for this
project:

- reading or changing another user's appointments, profile, reviews or favourites;
- acting with a role you do not have (for example a customer reaching `/api/admin` or `/api/barber` endpoints, or
  obtaining `admin` / `barber` claims);
- bypassing Firestore or Storage security rules;
- setting prices, statuses, roles or user IDs from the client in a way the server accepts;
- booking around the server-side rules (double booking a slot, booking blocked time, exceeding booking limits);
- secrets, credentials or private data exposed in the repository, the production bundle, API responses or logs;
- injection, stored XSS or similar issues in content shown to other users.

If you are not sure which category a problem belongs to, report it privately as described below.

## Reporting a vulnerability

Please report security vulnerabilities **privately** through GitHub Private Vulnerability Reporting:

**<https://github.com/asanbaev01/noir-barber/security/advisories/new>**

You need a GitHub account to submit a report. A useful report includes:

- a short description of the problem and its impact;
- the affected area (file, API endpoint, security rule or page);
- steps to reproduce, preferably against the local Firebase Emulator Suite (`demo-noir` project);
- the commit hash you tested.

**Please do not disclose vulnerability details in public Issues, pull requests, discussions or elsewhere until the
problem has been fixed.** If you accidentally opened a public issue about a vulnerability, please submit a private
report as well, without repeating the details publicly.

## Do not send real secrets

**Never include real secrets in a report:** no real passwords, API keys, tokens, service-account files, private keys
or personal data of real people. If your finding involves a secret, describe where it is exposed and what kind of
secret it is, without copying its value. Use made-up values and test accounts in examples.

Testing should be done on your own local setup with the Firebase Emulator Suite. Do not test against systems you do
not own or are not allowed to test, and do not try to access other people's data.

## Notes on the demo setup

- The accounts created by `npm run seed:demo` (`*@noir.demo`) and their password in `scripts/seed-demo.ts` exist only
  in the local Emulator Suite. The seed script refuses to run against any project that is not a `demo-` project.
  Their presence in the repository is intentional and is not a vulnerability by itself.
- Rate limiting in the API is kept in memory per function instance; it is a known design trade-off, not a global
  limit.
- Server secrets (`RESEND_API_KEY`, `TELEGRAM_BOT_TOKEN`) are meant to be stored in Google Secret Manager and are not
  part of this repository.

## Response

This is a project maintained on a best-effort basis. Reports are reviewed by the maintainer, but there is no
guaranteed response time or fix timeline.
