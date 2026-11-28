# Module contract v2: real data on Firebase SQL Connect

Masjid Hub is now a working system. Every module stores its records in **Firebase SQL Connect**, which is Cloud SQL for PostgreSQL. Signed-in users see only organizations they belong to, and only the modules they hold access to. This replaces the in-memory sample data of the demo.

Read these first: `docs/UI-SPEC.md` (binding UI rules, including the owner's decisions), `README.md`, `src/core/session.js` and `dataconnect/` (the core schema and operations: copy their patterns).

## Files you own (and nothing else)
| Path | What |
|---|---|
| `dataconnect/schema/<key>.gql` | Your tables |
| `dataconnect/connectors/<key>/<key>.gql` (+ `connector.yaml` with `connectorId: "<key>"`) | Your queries and mutations, in your own connector |
| `src/modules/<key>.js` (+ `src/modules/<key>-parts/*`, `<key>-data/*`) | Your module |
| `tests/modules/<key>.js` | Your end-to-end test, run by `tests/run.js` |
| `seed/<key>.json` | Optional demo data for demo organizations |

Do not edit the core (`src/core/*`, `dataconnect/schema/core.gql`, `dataconnect/connector/core.gql`, `tools/`, `tests/run.js`, workflows). If you need a core change, say so in your report.

## Naming (one shared schema, so names must not collide)
- **Types (tables)** start with your prefix in PascalCase: Events `Ev`, Giving `Gv`, People `Pp`, Religious `Rl`, Facility `Fc`, Education `Ed`, Volunteers `Vl`, Funeral `Fn`. Examples: `EvEvent`, `GvDonation`, `EdStudent`.
- **Operations** start with the same prefix: `EvListEvents`, `GvRecordGift`.
- Field names: camelCase, no underscores (SQL Connect does not allow `_` in field names).

## Table rules
Every table you create has these fields:
```graphql
type EvEvent @table {
  id: UUID! @default(expr: "uuidV4()")
  org: Org!                                   # tenant; implicit orgId
  # … your fields …
  createdAt: Timestamp! @default(expr: "request.time")
  createdBy: String! @default(expr: "auth.uid")
  updatedAt: Timestamp! @default(expr: "request.time")
}
```
- Money is an `Int` in **cents**. Dates use `Date`; moments use `Timestamp`. Status values are `String` with a documented set.
- Model real relationships with references (`event: EvEvent!`). Don't stuff lists into JSON when a table fits. `Any` (JSON) is acceptable for genuinely free-form extras.
- Sensitive data (health, custody, immunizations, funeral cases, donor giving history) goes in its own tables. Read it only through operations that require the right level (see below).

## Access rules: every operation, no exceptions
Levels per module: `view` < `edit` < `manage`. The core grants them in `Access(org, userUid, module)`.

```graphql
# READ: needs view
query EvListEvents($orgId: UUID!) @auth(level: USER) {
  access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: "events"}) @redact
    @check(expr: "this != null", message: "You do not have access to Events") { level }
  evEvents(where: {orgId: {eq: $orgId}}, orderBy: [{startsAt: ASC}]) { id title startsAt }
}

# WRITE: needs edit (use 'manage' for settings, deletes and money corrections)
mutation EvCreateEvent($orgId: UUID!, $title: String!, $startsAt: Timestamp!) @auth(level: USER) @transaction {
  # In MUTATIONS the lookup must sit inside `query @redact { ... }` (in queries it is a plain top-level field)
  query @redact {
    access(key: {orgId: $orgId, userUid_expr: "auth.uid", module: "events"})
      @check(expr: "this != null", message: "You do not have access to Events") {
      level @check(expr: "this in ['edit', 'manage']", message: "You need Edit access to Events")
    }
  }
  evEvent_insert(data: {orgId: $orgId, title: $title, startsAt: $startsAt})
  auditEvent_insert(data: {orgId: $orgId, module: "events", action: "event.create", entity: "event", summary: $title, actorEmail_expr: "auth.token.email"})
}
```
- **Every update and delete must also filter by `orgId`**, so a record from another organization can never be touched, even with a guessed id:
  `evEvent_update(first: {where: {id: {eq: $id}, orgId: {eq: $orgId}}}, data: {...})`
- Every mutation writes one `auditEvent_insert` in the same `@transaction`.
- To use a value from a lookup in a later step, read it from `response.query.<field>` in an `_expr` (see `AcceptInvite` in `connector/core.gql`).
- `@check` messages are shown to users as written. Write plain, helpful sentences.
- **Public operations** (`@auth(level: PUBLIC)`) are allowed only for the public flows the demo already had: event registration, donation intent, volunteer sign-up, scan-to-report, school application, imam service booking. Public operations may only **insert**. Set the status server-side (e.g. `status: "new"`), never return other people's data, and validate inputs with `@auth(expr: ...)` on `vars` where you can, for example lengths and allowed values.
- No operation without `@auth`. No `NO_ACCESS` operations unless you explain why.

## Client rules (`src/modules/<key>.js`)
- Remove all in-memory sample data from the production path. Real organizations start **empty**. Every list has a designed empty state that explains it in one line and offers the first action (`MH.emptyView(icon, title, sub, buttonHtml)`).
- Read with `MH.loader('<key>.<what>', () => MH.db.q('EvListEvents', {...}))`. It returns `{status:'loading'|'ready'|'error', data, error}` and re-renders when done. Show `MH.loadingView()` on first load and `MH.errorView(l.error, '<retry action>')` on error. The retry action calls `MH.invalidate('<key>.')` and then `MH.render()`.
- Write with `await MH.mutate('EvCreateEvent', vars, {btn: el, success: t('…'), invalidate: ['<key>.'], close: true})`. It disables the button while saving, shows the error message in a snackbar, refreshes your loaders and re-renders. `orgId` is added automatically when you leave it out.
- Gate the UI with `MH.can('<key>', 'edit')` and `MH.can('<key>', 'manage')`: hide or disable actions the user can't perform (the server enforces it anyway).
- `MH.onOrgChange(fn)`: reset your module state when the user switches organization.
- `home()`, `search()`, `create()`, `summary()` read only from data already loaded (start the loaders there, never await in them).
- User-entered text is stored as typed and shown in both languages as typed. UI labels stay bilingual through `t()`.
- External services are **not connected** yet: card payments, SMS, email, calendar sync and the Salah OS display. Record the action and show its status honestly, e.g. "Saved. Email sending is not connected yet." Never claim something was sent.

## Demo organizations
Provide `<Prefix>SeedDemo($orgId)`. It must require `admin` `manage` **and** a demo organization:
```graphql
org(id: $orgId) @redact @check(expr: "this != null && this.isDemo == true", message: "Sample data can only be added to a demo organization") { isDemo }
```
It inserts the demo's fictional sample data (a small, representative set). Declare it in `MH.register({... seed: '<Prefix>SeedDemo'})`. The core's **Add sample data** button (Organization settings → Settings, demo organizations only) calls it.

## Tests (`tests/modules/<key>.js`)
```js
// t = { page, key, step(name, fn), text(), waitText(regex), go(view), shot(name), q(op, vars), m(op, vars),
//       signInAs(email, pw), mkUser(email, pw), orgId, otherOrgId, admin:{email,password}, viewer:{email,password,uid} }
// You start signed in as t.admin with `manage` on your module in t.orgId (a demo org) and in t.otherOrgId.
// t.viewer has `view` on your module in t.orgId only. t.q / t.m return {ok, data} or {ok:false, error}.
module.exports = async function (t) {
  await t.step('events: create an event and see it listed', async () => { ... });
};
```
Cover: an empty state, create, edit, list, a public flow if you have one, a permission denial (a `view` user tries to write → denied), and a cross-organization denial (a guessed id from another org → denied). No page errors.

## Testing for real
The emulator cannot run in the agents' workspace (its download is blocked), so tests run on **GitHub Actions** against Google's real emulators on every push:
1. Work in your own worktree and branch (`/home/claude/oms-<key>`, branch `team/<key>`). Commit and push: `git -c push.negotiate=true push -u origin team/<key>`. If a push answers HTTP 429, wait 10 seconds and retry. Never force-push.
2. Find your run: `gh run list -R nsharawi/oms --branch team/<key> --limit 1`. Wait: `gh run watch <id> -R nsharawi/oms --exit-status`.
3. Read results: `gh run view <id> -R nsharawi/oms --log | grep -E "PASS|FAIL|has errors|Cannot query|Errors:|\[sqlconnect\]|\[browser\]"`. Schema and connector compile errors appear under the step "Show SQL Connect emulator log on failure".
4. To run only your module's tests in CI, the workflow passes `OMS_MODULE` from the branch name (`team/<key>` runs core plus your module).
5. Before pushing, always run `python3 tools/build.py` and `node --check` on your JS files.

## Files: documents for any module (`MH.files`)
Core service (Files team): `src/core/files.js`, `dataconnect/schema/files.gql` (`FlFile`), connector `files`, Cloud Function `files` (`functions/files.js`).

**Where bytes live.** Cloud Storage, `orgs/{orgId}/{module}/{fileId}`. `storage.rules` deny every client read and write, because Storage rules cannot read SQL Connect. All uploads, downloads and deletes go through the `files` function, which verifies the Firebase ID token, reads the caller's `Access` row with the Admin SDK, detects the real file type from the bytes, and writes an `AuditEvent` row.

**Access** is checked on the module that owns the file:

| Action | Needs |
|---|---|
| List or open a file | `view` |
| Upload, rename | `edit` |
| List or open a file marked sensitive | `edit` |
| Delete, mark or unmark sensitive | `manage` |

**Limits.** 20 MB per file. Allowed: PDF, JPEG, PNG, GIF, WebP, HEIC, Word/Excel/PowerPoint (`.docx .xlsx .pptx`, legacy `.doc .xls .ppt`), `.txt`, `.csv`. Macro-enabled Office files, HTML, SVG and executables are refused. The phone scanner makes up to 40 pages per PDF.

**Module API** (all calls are scoped to the current organization):
```js
// An M3 "Files" card with Upload, Scan, the list, preview, download and (by level) rename / sensitive / delete.
// Put the returned HTML in your view or a dialog; the card loads and repaints itself.
MH.files.attach({module: 'funeral', entity: 'case', entityId: caseId,
                 title: t('fn_docs'),       // optional, default "Files"
                 sensitive: true,           // optional: new uploads are marked sensitive
                 onChange: files => {} })   // optional: called with the list after each load
await MH.files.list({module, entity, entityId})              // → [{id, name, type, size, pages, sensitive, source, createdAt}]
await MH.files.upload({module, entity, entityId}, blob, {name, sensitive, source: 'upload'|'scan', progress: p => {}})
                                                              // → {id, name, type, size, pages, sensitive}
MH.files.refresh({module, entity, entityId})                  // reload a card after your own upload
await MH.files.blob(fileId)                                   // → Blob (audited as file.view)
MH.files.preview(fileId, {name, type})                        // preview dialog with Download
await MH.files.download(fileId, name)                         // save to the device (audited as file.download)
await MH.files.remove(fileId)                                 // manage only
MH.files.scan({filter: 'color'|'gray'|'bw', name, onPdf: (blob, name, pages) => {}, onCancel})  // scanner → one PDF Blob
await MH.files.pdfLib()                                       // pdf-lib 1.17.1, loaded on first use
await MH.files.call('fax', '/status', {query, method, body, blob})  // call a Masjid Hub Cloud Function with the user's ID token
```
`entity` is a short word for the record type (`^[a-z][a-zA-Z0-9_-]{0,39}$`), `entityId` the record id (letters, digits, `_ . : -`, up to 100). Files stay when a record is deleted; delete them first if they must go.

**Operations** (connector `files`): `FlListFiles`, `FlListSensitive`, `FlRecentPdfs`, `FlRename`, `FlSetSensitive`. **Function routes** (`files`): `POST /upload`, `GET /download`, `POST /delete`. Audit actions: `file.upload`, `file.view`, `file.download`, `file.rename`, `file.sensitive.on|off`, `file.delete`.

**Documents library.** The optional module `files` ("Documents", off by default) is the organization's own file cabinet (`entity: 'library', entityId: 'org'`). Its `Access` key `files` also covers those files.

**Fax module** (`fax`, prefix `Fx`, optional, off by default): sends PDFs through Telnyx Programmable Fax with a bilingual cover sheet, receives faxes into the organization's Received list, and keeps a log and monthly page counts. Secrets `TELNYX_API_KEY` and `TELNYX_PUBLIC_KEY` live in Secret Manager. Until the key is added, the module saves drafts only and says so.
