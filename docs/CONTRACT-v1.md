# Masjid Hub — module contract

Masjid Hub is an **organization management system for masjids**. A small **core** (shell, home dashboard, departments page, search, Create menu, apps launcher, dialogs, i18n) loads **modules**. Every department is a module file that registers itself with `MH.register({...})`.

Workspace root: `/tmp/claude-0/-home-claude/c4c69582-62b5-5495-afda-ecfb9156821f/scratchpad/hub/`

| Path | What it is | Who edits |
|---|---|---|
| `core-body.js` | Core logic (read it — it's ~250 lines) | Lead only |
| `reference/v3-monolith.html` | Previous all-in-one demo. **Holds the full CSS component library and the old version of most modules.** Read the CSS and your module's old code. | Nobody |
| `build.py` | Rebuilds `index.html` and `test-<key>.html` | Lead only (you may run it) |
| `modules/_example.js` | Minimal module using every hook | Nobody |
| `modules/<your key>.js` | **Your module. The only file you create or edit.** | You |
| `test-<your key>.html` | Core + only your module. Open it in Playwright to test. | Generated |

Do **not** edit any other file. Scratch files go in `hub/scratch-<your key>/`.


> **Read `UI-SPEC.md` (same folder) too. It is binding.** It holds the owner's M3 + Google Workspace specification and the owner's overriding decisions (Cairo, Workspace blue, Outlined icons). Where it conflicts with this file, UI-SPEC.md wins. Desk-only page actions now appear from 600px up, and the phone FAB only below 600px.

## Design rules (non-negotiable)
- **Google Material 3** components and behavior, inside a **Google Workspace** style shell (already built). Your pages must feel like a Google Workspace app (Gmail/Drive/Calendar/Classroom): calm, list- and card-based, clear hierarchy, tonal buttons, chips for filters, outlined text fields, dialogs for create/edit flows, snackbars for confirmations.
- Font is **Cairo** (already loaded). Icons are **Material Symbols Rounded** via `MH.ms('icon_name')`.
- **Colors only from theme tokens** (`var(--primary)`, `var(--surface-low)`, `var(--on-surface-variant)`, `var(--error-container)`, …). No literal colors. Must work in light and dark.
- **User-friendly**: a volunteer with no training should understand every screen. Plain words, obvious primary action, sensible defaults, validation messages that say how to fix.
- **Bilingual**: every visible string goes through `t('key')` with **both `en` and `ar`** in your `i18n`. Arabic must be natural Modern Standard Arabic. The layout flips to RTL automatically; use logical CSS (`margin-inline-start`, `inset-inline-end`) and add class `flip` to directional icons (`arrow_back`, `chevron_right`, `send`).
- **Phone width (400px) must work** with no horizontal page scroll. Desktop ≥840px shows the drawer; phone shows bottom nav and your `fab()`. On desktop the FAB is hidden, so put the main action in your page too (`btn` with class `desk-only`, or always-visible).
- **No external libraries, no network calls, no localStorage.** Plain ES2020 in an IIFE. Keep the file under ~70 KB.
- Sample data is **clearly fictional**, realistic for a mid-size US masjid ("Masjid Al-Huda"), respectful in tone. Use `MH.NAMES` / `MH.NM(i)` for people where convenient. Dates around late Nov – Dec 2026 (today in the demo ≈ Thu Nov 26, 2026).

## Namespacing (prevents collisions between teams)
- Module `key` = your file name. Action names, element `id`s, CSS classes and i18n keys you add must start with your **prefix** (e.g. `ev_`). The exceptions are the required i18n keys `mod_<key>` and `mod_<key>_d`.
- Keep your state in `MH.state.<key>`. If another module could use your data later, expose read-only helpers on `MH.data.<key>`. Never read another module's internals.

## `MH.register({...})` — fields
```js
MH.register({
  key: 'events',            // required, = file name, = URL hash (#events)
  icon: 'event',            // Material Symbol for drawer, launcher, departments
  core: true,               // true = always on (core department); false = optional module
  defaultOn: true,          // optional modules only
  order: 10,                // drawer/departments order
  i18n: { en:{ mod_events:'Events', mod_events_d:'One-line description', ... }, ar:{ ... } },
  css: `...`,               // optional, injected once; prefixed classes, tokens only
  init(){},                 // optional, runs once at register
  view(){ return html },    // REQUIRED. Your whole page. Manage sub-pages with your own state.
  summary(){ return 'one line' },          // departments card subtitle, e.g. '4 open work orders'
  home(){ return {                          // contributions to the Home dashboard (all optional)
    tiles:[{icon, value, label, act:'go', data:{v:'events'}, alert:false}],   // big stat tiles (keep to 1–2)
    upcoming:[{date:Date, title, sub, act, data}],                            // merged & date-sorted
    attention:[{icon, tone:'hi'|'md'|'lo'|'pri'|'ter', title, sub, tag:{tone:'bad'|'warn'|'ok'|'info'|'neutral', label}, act, data}],
    banners:['<html>'],     // rare, urgent only (e.g. janazah announcement)
    cards:['<html>']        // e.g. featured campaign card
  }},
  search(q){ return [{icon, title, sub, act, data}] },  // q is lowercase; match en+ar; return ≤5
  create(){ return [{icon, label, act, data}] },        // items for the Workspace "Create" menu
  fab(){ return {icon, label, act, data} | null },      // phone FAB for current sub-page
  actions:{ ev_open(d, el){...} },          // click handlers; d = element.dataset
  onInput(e){ return true if handled },     // delegated 'input' events (check e.target.id prefix)
  onChange(e){ return true if handled }     // delegated 'change' events
});
```
Clicking any element with `data-act="name"` calls `actions.name(el.dataset, el)`. Pass ids etc. as `data-id="…"`. Core actions you can use: `go` (`data-v="<view>"`), `closeDlg`, `openDept` (`data-k`).

## `MH` helpers
`t(key, vars)`, `L({en,ar})`, `esc(str)` (**always escape user/data text**), `ms(icon, cls)`, `$(sel)`, `P(en,ar)`, `NAMES`, `NM(i)`, `initials(name)`, `dataAttrs(obj)`, `money(n)`, `fDay(d)`, `fFull(d)`, `fTime(d)`, `fMon(d)`, `hash(str)`, `qr(text,size)` (decorative QR svg), `kv(icon,label,valueHtml)`, `tiles([[icon,value,label],…])`, `pageHead(title, extraHtml)`, `deptHead(title, act='go', v='departments', extraHtml)` (back arrow header), `listItem({date|avatar|icon,tone,sq,title,sub,tag,trail,act,data})`, `head(title, icon='close', act='closeDlg', data)` (dialog header), `openDlg(html)`, `closeDlg()`, `snack(msg, icon)`, `render()`, `go(view)`, `isOn(key)`, `lang`, `view`.

Dialog markup: `openDlg(head(title) + '<div class="dlg-body">…</div><div class="dlg-foot">…buttons…</div>')`. Re-calling `openDlg` replaces the open dialog's content (use it to redraw forms with errors).

## CSS components already available (see `reference/v3-monolith.html` `<style>`)
Type: `t-display t-headline t-title-l t-title-m t-title-s t-body-l t-body-m t-body-s t-label-l t-label-m muted num`.
Layout: `page-head section section-h grid g2 g4 cols divider empty`.
Buttons: `btn filled|tonal|outlined|text`, `lg`, `block`, `has-icon`, `btn-row`, `icon-btn`, `fab`; add `st` for the M3 state layer (hover/press).
Selection: `chips` + `chip` (`on`), `seg` (segmented button, `full`), `tabs` + `tab` (`on`, inner `count`), `switch` (`on`, role=switch), `check-row` + `cb` (`on`).
Containers: `card` (`outlined|filled|elev`), `stat`, `list` + `li` (+ `grow`), `lead` (`hi md lo pri ter`, `sq`), `avatar`, `datebox`, `tag` (`ok warn bad info neutral`), `bar` (`thick`, `bad`), `kv`, `mini-stats`, `ticket`, `qr`, `promo`, `phone-note`, `total-row`, `amounts`/`amt`, `ev-grid`/`ev-card`/`ev-art cat-*`, `fund-grid`/`fund-card`, `dept-grid`, `team-grid`, `skills`, `success-ic`.
Forms (M3 outlined fields): `form`, `tf` (+ `lbl`, `help`, `trail`, `err`), `row2`, `switch-row`, `search` (pill search field).

## Testing (required before you report)
1. `cd hub && python3 build.py` (safe to run any time).
2. Write a Playwright script in `scratch-<key>/` that opens `test-<key>.html` at **1366×860 and 400×860**, in **English and Arabic** (`MH` exposes nothing for lang — click `#langBtn`), visits your page, exercises every action/dialog/form (including validation errors), checks the Home dashboard and global search (`#gq`), and fails on any `pageerror`. Playwright is preinstalled: `require('playwright')`, `chromium.launch()`.
3. Take a few screenshots (`deviceScaleFactor:1`) and look at them; fix overflow, clipped text and RTL issues. Note: Google Fonts are offline in this sandbox, so icons render as their names — ignore that.
