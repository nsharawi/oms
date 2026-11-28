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

Do not edit the core (`src/core/*`, `dataconnect/schema/core.gql`, `dataconnect/schema/workflows.gql`, `dataconnect/connector/core.gql`, `dataconnect/connectors/workflows/`, `tools/`, `tests/run.js`, `tests/core/`, CI workflows). If you need a core change, say so in your report.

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
- **Saving from a dialog: switch to the new options.** Use `close:'own'` instead of `close:true`, and `refresh:['<key>.']` instead of `invalidate:['<key>.']` (see "Core APIs for modules" below). The old options still work for now and will be retired once every module has switched.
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

## Core APIs for modules (wave 2)
All of these are on `window.MH`. They follow Material 3 and Google Workspace patterns, work at 400 px and in Arabic (RTL), and are covered by `tests/core/platform.js`.

### Saves close only their own dialog: `close:'own'`
```js
await MH.mutate('EvCreateEvent', vars, {btn: el, success: t('…'), refresh: ['events.'], close: 'own'});
```
- `close:'own'` closes the dialog **only if the dialog the save started from is still the one open**. The core counts dialog *generations*: a generation starts when `MH.openDlg` opens a dialog while none is open. Calling `MH.openDlg` again while a dialog is open (redrawing it, e.g. to show validation errors) keeps the generation, so a dialog that redraws itself during a slow save is still closed. If the user closed it and opened another dialog meanwhile, the new one stays open. If the save was started from a page button (not inside a dialog), nothing is closed.
- `close:true` keeps the old behavior (closes whatever is open). Switch to `'own'`.
- `MH.dlgIsOpen()` and `MH.dlgGen()` expose the same facts if you manage dialogs yourself. `MH.openDlg(html, {onClose})` runs `onClose` once when that dialog is closed by any means (close button, scrim, Esc, `closeDlg`).

### Reload without blanking the page: `MH.refresh(prefix)`
```js
MH.refresh('events.');                         // returns a promise; re-renders when the new data is in
await MH.mutate(op, vars, {refresh: ['events.']});
```
- Re-runs every loader whose key starts with the prefix but **keeps its current data on screen** until the new data arrives: `status` stays `'ready'` and `l.refreshing` is `true` meanwhile. Loaders that have no data yet (or failed) are dropped, as `invalidate` does. If a reload fails, the old data stays and a snackbar shows the error.
- `MH.invalidate(prefix)` still drops data (spinner on next render). Use it only when you really want the old data gone (e.g. after switching what a list shows).
- Learned from Education's `refresh()` in `src/modules/education-src/src/05-data.js`; that module can now use the core one.

### Guided multi-step flows: `MH.wizard(config)`
For a create flow with more than one screen of questions, or one that must be done in order. Modeled on the Material stepper, Google Workspace setup and TurboTax-style interviews: one topic per step, numbered stepper with the current step's title, validation before moving on, a review step, and a draft that survives an accidental close.
```js
const w = MH.wizard({
  id: 'events.new',                       // draft key (kept per organization and user, in memory until reload)
  title: t('ev_new'),                     // dialog title
  initial: {title: '', date: ''},         // starting values
  finishLabel: t('ev_create'),            // label of the last button (default "Finish")
  review: true,                           // default: adds a Review step listing each step's summary with "Change"
  steps: [
    { id: 'basics', title: t('ev_basics'), sub: t('ev_basicsSub'),       // sub is optional
      render: (v, errs, w) => MH.field({id: 'ev_t', label: t('ev_title'), value: v.title, err: errs.title, autofocus: true}),
      read: (v) => ({title: MH.val('ev_t')}),                            // copy inputs into the values
      validate: (v) => v.title ? null : {title: t('ev_titleErr')},       // {} or null = valid; messages say how to fix
      summary: (v) => [[t('ev_title'), MH.esc(v.title)]],                // rows for the review step (values are HTML)
      skip: (v) => false },                                              // optional: leave a step out
    /* … */ ],
  onFinish: async (v, btn, w) => {        // return a truthy value on success; the wizard then closes its own dialog
    return await MH.mutate('EvCreateEvent', {...}, {btn, refresh: ['events.'], success: t('ev_created')});
  }
});
w.open();             // or w.open({title: 'prefill'}) to start fresh with values (ignores a saved draft)
```
- Back / Next / Finish in the footer; Enter in a one-line field means Next. Completed steps in the stepper are buttons that go back to them. On phones the stepper becomes "Step 2 of 4", the step title and a progress bar.
- Closing the dialog part-way keeps a draft in memory and says so in a snackbar; the next `open()` offers **Resume** or **Start over**. Drafts are dropped on finish, on organization switch and on reload. `w.hasDraft()`, `w.discard()`.
- `MH.field({id, label, value, kind:'text'|'email'|'number'|'date'|'textarea'|'select', options:[[value,label]], err, help, optional, autofocus, dir, attrs})` draws the standard M3 outlined field with its error or help line; `MH.val(id)` reads a field (trimmed) or a `.switch` (true/false).

### First-run "Get started" checklist: `onboarding`
```js
MH.register({key: 'events', …,
  onboarding: () => [                      // array, or a function returning one
    {id: 'first', title: t('ob_ev1'), sub: t('ob_ev1s'), done: () => evLoaded() ? events.length > 0 : null, act: 'evNew'},
    {id: 'reg',   title: t('ob_ev2'), done: () => …, act: 'evOpenSettings', data: {tab: 'reg'}}]});
```
- Shown as a card on Home (at most three modules at a time) to people with **Edit** on the module, until every item is done or the person hides it (remembered per organization on this device). The first unfinished item gets a **Start** button that runs `act` with `data`.
- `done()` returns `true`, `false`, or `null` while its data is still loading (the card waits rather than flashing). Start your loader in `done()` or in `home()`.
- `MH.onboardingCard('<key>')` returns the same card's HTML, e.g. for your module's empty state.

### Workflows on your records: `MH.workflowCard(...)` and `MH.startWorkflow(...)`
Organization admins build workflows (Workflows → Set up) and choose which area each belongs to: a module key, or "Whole organization" (access key `workflows`). An item attached to your module **follows your module's access**: View sees it, Edit moves it, fills its fields and comments, Manage deletes it; approval steps add their own rule (the requester can never approve). The server enforces all of it (`dataconnect/connectors/workflows`).
```js
// on a record page (returns '' when no workflow exists for your module and the record has none)
html += MH.workflowCard({module: 'facility', entity: 'workorder', entityId: wo.id, entityLabel: wo.title});
// a "Start workflow" action of your own
MH.startWorkflow({module: 'facility', entity: 'workorder', entityId: wo.id, entityLabel: wo.title, stay: true});
// optional: let the Workflows page open your record from an item's "Linked to"
MH.register({key: 'facility', …, openRecord: (entity, entityId) => { st.open = entityId; MH.go('facility'); }});
```
- `entity` is your own short record kind (e.g. `workorder`); a workflow may be limited to one entity kind. `entityId` is stored as text.
- The card lists the record's items with their step and due date and opens them on the Workflows page; it offers **Start workflow** to people with Edit when an active workflow exists for the module.
- Items also appear in Workflows → My work / Board / All items, on Home under "Needs attention" (approvals waiting for you, overdue items assigned to you), in the notification count, and in global search.
- Notifications that a step asks for are recorded in the item's history as **not sent**, because email is not connected.

### Wave 4 additions
- **`MH.workflowCard(spec)` repaints itself**, also inside dialogs, whenever workflow data arrives or changes, the way `MH.files.attach` does. Return value is a slot (`<div data-wfc>`); put it in your HTML once and leave it. `spec.onChange(items)` is called when the record's items change (not on the first paint). Polling, `setTimeout` redraws and forced dialog redraws for the card can be removed.
- **Private items: `sensitive:true`.** Set it on a workflow (builder: "Private"), or pass it on `MH.workflowCard({... sensitive:true})` / `MH.startWorkflow({... sensitive:true})` for records that are personal (Family cases, new Muslims). A private item needs **Edit** on the area to be seen: the server leaves it out of every list for View-only members, refuses `WfItem` without Edit, never shows it through workflow oversight, and does not write its title into the audit log. The card returns nothing for a private record when the person lacks Edit.
- **Wizard:** `title`, `finishLabel`, `initial`, and each step's `title` / `sub` may be functions of the current answers `(v, w)`; they are evaluated on every redraw, so they follow the language too. `MH.wizard.current()` returns the open wizard; `w.redraw()` redraws the current step after an action changed `w.v` (typed answers are read first). `onReset()` runs on Start over; `onDiscard()` runs when a draft is discarded (`w.discard()`) or a `noDraft` wizard is closed part-way. `noDraft:true` never keeps a draft (use it for sensitive intakes on shared devices). `w.suspend()` steps aside with every answer kept, `w.resume()` brings it back.
- **`MH.field` option groups:** `options:[['', 'Choose'], {group:'Weekdays', options:[['mon','Monday'], …]}]`.
- **`MH.refresh(prefix)`** now also re-runs a load that was already in flight when called, so a write made during that load is never missed.
- **Scanner above dialogs:** `MH.files.scan()` opens above any open dialog. Its own page menu and discard question open inside the scanner; Esc closes the scanner (or its menu), never the dialog underneath, and it never calls `closeDlg()` on yours.
- **Add sample data** reports modules whose seed says the data is already there as "Already added", not as failed. Make your seed's `@check` message contain the word "already" when that is the reason.
- **Workflow templates** now cover offboarding, divorce (private), offering count, campaign approval, policy adoption, month-end close, budget adoption, room booking, vendor onboarding, membership, change orders, student withdrawal, guest khatib vetting, new Muslim care (private), visits and background check renewal; Nikah can be installed for Family (entity `marriage`). Each template's `entity` matches the entity your workflow card and `openRecord` use.

## Pitfalls (learned the hard way)
- **`_or` next to plain fields in a `where`** makes the SQL Connect emulator fail *every* operation in that connector with "not supported". Wrap everything in `_and:[{...}, {_or:[...]}]`.
- **`vars.x == null` in CEL crashes the emulator** at startup. Use non-null variables with an empty-string or boolean default, or a separate boolean claim (`vars.hasX`).
- **`list` is reserved** as a variable name.
- **Postgres allows at most 100 arguments per JSON object**: an object type with more than about 50 selected fields fails. Split the selection.
- **Every list field needs an explicit `limit:`**; SQL Connect returns 100 rows by default.
- **Delayed autofocus timers must not steal focus.** A `setTimeout(...focus())` after drawing must check that its dialog or view is still the one shown and that the person is not already in another field (the core `openDlg` does this). Otherwise typed text lands in the wrong field.
- Two fields with the same name in one operation need aliases (`a: x_deleteMany(...)`, `b: x_deleteMany(...)`).

### Permissions and delegations (owner rule: "permissions and delegations decide, admin controlled")
- **No hidden defaults.** Role presets in the invite / access dialog never set the Workflows level; the admin chooses it like any other area ("Not set by a role. Choose the level yourself."). Presets only pre-fill the other selects, which the admin reviews before saving.
- **Workflow oversight** (admin `manage` grants and revokes it in a member's access dialog; audited as `workflow.oversight.grant` / `.revoke`): the member may **view** workflow items in every area or in chosen areas. It never lets them move, fill in, comment or approve. Enforced in `WfOversightItems` and `WfItemOv`; writes still require the module's own Edit access.
- **Approval delegation** ("Out of office", Workflows → My work, or an admin in the member's access dialog): an approver's approvals may be given by another member between two dates. Only admins can delegate for someone else. The delegate must hold Edit (Manage when the step needs Manage) in that area, and the person they act for must hold the access the step needs. The requester can never approve their own item (neither as delegate nor through one), and the acting person and the person they act for count as **one** person for two-person approvals. Enforced by `WfApproveFor` / `WfDeclineFor`; history shows "approved by X on behalf of Y"; creating, ending and using a delegation is audited. Active delegations show on the person's Home and as tags in the admin's member list.
- Modules do nothing for this: items attached to your records get it automatically.

### Tests
`tests/run.js` gives every suite `t.dlgText()` (text of the open dialog) and `t.snackText()` (text of the visible snackbar), because dialogs and snackbars sit outside `#main`. Core suites live in `tests/core/` and run on every branch; `team/<key>` runs core plus that module's suite, and a core branch (no module of that name) runs every module.

### Version notice
`tools/build.py` stamps a build id into the page (`<meta name="mh-build">`, `MH.build`) and into `web/version.json` (served no-cache). An open tab checks it when it regains focus and every 4 minutes; when a newer build is published it shows "A new version of Masjid Hub is available" with **Reload**. Nothing to do in modules.

## Public pages behind a secret link (`MH.pub`, core `src/core/public.js`)
For a form a person outside the organization fills **without signing in**, scoped to one record (Funeral family form today; Dawah visits and school applications can adopt it).
- **Route:** `#f/<prefix>.<token>` renders a signed-out page in `#main` (also when someone is signed in). Unknown prefixes or malformed links show "This link is not valid".
- **API:** `MH.pub.route(prefix, {view(token) => html})`, `MH.pub.newToken(prefix)` (128-bit random, base64url), `await MH.pub.hash(token)` (SHA-256, 64 hex), `MH.pub.url(token)`, `MH.pub.current()`.
- **Rules for the module's operations:** store **only the hash** (never the token); show the link to staff once. Public operations use `@auth(expr: "size(vars.h) == 64 ...", insecureReason: ...)`, look the link up by hash **and** `orgId`, require it to be unexpired, not revoked and (for writes) not locked, write only the outsider's own fields, return only that record's form, and write an `auditEvent` row with `actorUid: "public"` (opened, saved, confirmed). Expiry is set server-side from a bounded number of days. Staff create, lock, revoke and apply with normal Edit-level operations.
- **Reads without an organization:** call `MH.db.q(op, vars, {org:false})` so `orgId` is not added; pass `orgId` explicitly to public mutations (from the public read).
- **E-signature:** today a typed name plus an attestation checkbox with a server timestamp (`signMethod: "typed"`); a provider can later set its own `signMethod` and `signRef`.
- Email and SMS are not connected: staff copy the link; say so on screen.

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
