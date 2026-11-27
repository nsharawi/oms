# Masjid Hub (OMS)

Organization management system for masjids, by Paltech LLC / Salah OS.
Google Material 3 in a Google Workspace-style shell, English and Arabic.

## Architecture

| Layer | Technology |
|---|---|
| Hosting | Firebase Hosting (`web/`, built from `src/`) |
| Sign-in | Firebase Authentication: Google, Microsoft, email link |
| Database | Firebase SQL Connect (Cloud SQL for PostgreSQL) |
| Access control | Per organization, per module: `view` < `edit` < `manage`, enforced in every SQL Connect operation with `@auth` / `@check` |
| Change log | `AuditEvent`, written in the same transaction as each change |
| Tests | Playwright end-to-end against the Auth, SQL Connect and Hosting emulators, on every push |
| Deploy | GitHub Actions → Firebase, on push to `main`, after tests pass |

```
dataconnect/   schema (*.gql tables) and connector (queries and mutations with access rules)
src/core/      shell, session (sign-in, organizations, access), styles, strings
src/modules/   one file per department module (events, giving, people, religious, facility, education, volunteers, funeral)
tools/build.py builds web/index.html and copies modules
tests/run.js   end-to-end tests
docs/          UI spec and module contract
```

## Develop

```
npm ci
npm run build
npx firebase emulators:exec --project demo-oms --only auth,dataconnect,hosting "node tests/run.js"
```
Opening `web/` on `localhost` uses the emulators automatically.

## Deploy

Pushing to `main` runs the tests, then deploys hosting and SQL Connect when the repository secret
`FIREBASE_SERVICE_ACCOUNT` (a service-account JSON key) is set. Without it, the workflow only tests.
The target project defaults to `paltech-oms-app` (display name "paltech-oms"); set the repository variable `FIREBASE_PROJECT_ID` to override.

## Organizations and access

- Platform admins (verified `@paltechz.com` email) create organizations.
- Organization admins (`admin` module, `manage`) invite people by email and choose a level per module.
- An invitation is accepted only by a signed-in user whose verified email matches it.
