# UI-SPEC — binding for every team (from the product owner)

## Owner decisions that OVERRIDE the spec below
1. **Font: keep Cairo** for all text, in English and Arabic. Ignore §4.2's Google Sans / Roboto / IBM Plex.
2. **Color: keep Google Workspace blue** (`#0B57D0` seed), which is already the core palette. Ignore the emerald tokens in §4.1. The `--md-sys-color-*` names in §4.1 are now **aliases** in core. You may use them or the existing short tokens (`--primary`, `--surface-c`, …); both resolve to the blue palette in light and dark.
3. **Icons: Material Symbols Outlined**, which the core loads. Use `MH.ms()`. Use `FILL 1` only for selected/active states.
4. **Phone search**: below 600px the top bar shows a search icon that opens a full-screen M3 search view. Core already does this.

## What the core (lead) already implemented from this spec
- The 3-region Workspace shell. The Top App Bar is 64px with menu, brand, a 720px pill search, and notifications / help / settings / apps / avatar.
- Navigation: drawer 256px ↔ rail 80px; rail at 600–1199px; bottom bar + modal drawer below 600px.
- A rounded canvas from 600px up.
- The `/` key focuses search; `Esc` closes search, menus, dialogs and the drawer.
- Landmarks.
- A 2px focus ring.
- State layers: 8% hover, 10% focus, 12% pressed.
- M3 disabled buttons.
- Reduced-motion guards.
- An Extended FAB "Create" with elevation 1.

**Breakpoint change for modules:** page actions marked `desk-only` now show from **600px** up, and the phone FAB shows only **below 600px**.

---

# Masjid Hub — Material Design 3 (M3) & Google Workspace UI/UX Review & Developer Specification

**Document Purpose:** UI/UX Audit + Engineering Handoff Specification  
**Design System:** Google Material Design 3 (M3) + Google Workspace Web Application Patterns  
**Target Platform:** Responsive Web App (Desktop, Tablet, Mobile Web)

---

## 1. UI/UX Review of Current Input (`Masjid Hub.md`)

### What Was Reviewed
The provided file currently defines a minimal top-level header structure:
- **Brand Icon:** `mosque` (Material Symbol)
- **App Title:** `Masjid Hub`
- **Primary Utility:** `search`

### Audit Findings & Gap Analysis

| Area | Current State | M3 / Google Workspace Assessment | Priority |
| :--- | :--- | :--- | :--- |
| **Brand Lockup** | Uses `mosque` icon + `Masjid Hub` text. | **Good foundation.** `mosque` is a native Material Symbol. Needs explicit M3 sizing (`24px–28px` icon, `22px` title), `12px` spacing, and a leading menu toggle (`menu`) for Workspace drawer parity. | High |
| **Search Pattern** | Standalone `search` element. | **Needs elevation to Workspace pattern.** On desktop/tablet web, Google Workspace apps (Drive, Gmail, Calendar) use a persistent, pill-shaped **M3 Search Bar** (`height: 48px`, `border-radius: 28px`) rather than a hidden icon. Collapse to an icon button only on compact mobile viewports (`< 600px`). | High |
| **Application Shell** | Missing navigation & layout regions. | **Missing core shell.** Requires a 3-region Workspace shell: Top App Bar (`64px`), Collapsible Navigation Drawer/Rail (`256px` / `80px`), and a rounded primary content canvas (`border-radius: 16px`). | Critical |
| **Visual Hierarchy & Elevation** | Undefined. | **Adopt Tonal Elevation.** Avoid heavy drop shadows; use M3 surface container tiers (`surface-container-low` for the outer Workspace frame, `surface` for the main content pane). | High |
| **Accessibility & Localization** | Undefined. | **Must plan early.** Needs WCAG 2.1 AA contrast, `48×48px` touch targets, keyboard shortcuts (`/` for search), and **RTL / Arabic typography support** for Islamic dates, verses, or bilingual announcements. | High |

---

## 2. Google Workspace + M3 Layout Architecture

To feel unmistakably like a Google Workspace web app (e.g., Google Drive, Gmail, Calendar), implement the **"Framed Workspace Canvas"** layout:

```text
+---------------------------------------------------------------------------------+
| [≡]  [mosque] Masjid Hub    [ (🔍) Search prayers, events, programs...  (⚙) ]  [🔔] [?] [👤] |  <- Top App Bar (64px)
+------------------+--------------------------------------------------+-----------+
|  [ + Quick Act ] |  ╭────────────────────────────────────────────╮  |   [🕌]    |
|                  |  │  Main Content Canvas (surface / #FFFFFF)   │  |   [📅]    |
|  (🏠) Home       |  │                                            │  |   [📢]    |
|  (🕌) Prayer     |  │  • Rounded top/all corners (16px)          │  |           |
|  (📅) Events     |  │  • Scrollable independently of shell       │  |  Right    |
|  (❤️) Donations  |  │  • Max content width or responsive grid    │  |  Utility  |
|  (👥) Community  |  │                                            │  |  Rail     |
|  ──────────────  |  │                                            │  |  (56px)   |
|  (⚙️) Settings   |  ╰────────────────────────────────────────────╯  |           |
+------------------+--------------------------------------------------+-----------+
   Nav Drawer (256px)            Primary Workspace Canvas              Optional
```

### Responsive Breakpoints (M3 Window Size Classes)

| Window Class | Breakpoint | Navigation Pattern | Search Pattern | Content Columns |
| :--- | :--- | :--- | :--- | :--- |
| **Compact (Mobile)** | `< 600px` | Bottom Navigation Bar (`80px` height, 3–5 items) + Modal Drawer | Search icon in Top Bar expanding to full-screen M3 Search View | 4 columns (`16px` margins) |
| **Medium (Tablet)** | `600px – 839px` | Left **Navigation Rail** (`80px` wide) | Compact M3 Search Bar (`min-width: 280px`) | 8 columns (`24px` margins) |
| **Expanded (Desktop)** | `840px – 1199px` | Collapsible Navigation Rail / Drawer | Full M3 Search Bar (`max-width: 720px`) | 12 columns (`24px` margins) |
| **Large / Extra Large** | `≥ 1200px` | Persistent **Navigation Drawer** (`256px` wide, collapsible to `80px` rail) + Optional Right Side Panel (`56px` / `320px`) | Full M3 Search Bar (`max-width: 720px`) | 12 columns (`24px` margins) |

---

## 3. Component Specifications for Developers

### 3.1 Top App Bar (Workspace Header)
- **Height:** `64px` fixed (`padding: 8px 16px`).
- **Background:** `var(--md-sys-color-surface-container-low)` (blends seamlessly with the left navigation rail).
- **Left Group (`min-width: 238px` on desktop to align with drawer):**
  - **Drawer Toggle Button:** `48×48px` hit target, `24px` `menu` Material Symbol, circular hover state layer.
  - **Brand Lockup:** `mosque` Material Symbol (`28px`, `primary` color) + `Masjid Hub` (`22px`, font-weight `400`, `on-surface` color, `gap: 10px`).
- **Center Group (Global Search Bar):**
  - **Shape:** Full pill (`border-radius: 28px`).
  - **Dimensions:** `height: 48px`, `width: 100%`, `max-width: 720px`.
  - **Background:** `var(--md-sys-color-surface-container-high)` resting; transitions to `var(--md-sys-color-surface)` with M3 Elevation Level 2 shadow on focus/active.
  - **Icons:** Leading `search` icon (`24px`), placeholder `"Search Masjid Hub..."`, optional trailing `tune` (advanced filter) button.
  - **Behavior:** Pressing `/` anywhere outside an input focuses the search bar. Typing opens an attached M3 Search Suggestions popover (`border-radius: 0 0 28px 28px`).
- **Right Group (Utilities):**
  - Icon buttons (`40×40px` visual, `48×48px` hit area) for Notifications (`notifications`), Help (`help`), Settings (`settings`), and User Profile Avatar (`32×32px` circle).

### 3.2 Navigation Drawer & Rail
- **Primary Action (Extended FAB):** Positioned at the top of the drawer (`margin: 8px 12px 16px`).
  - Style: `border-radius: 16px`, `height: 56px`, `padding: 0 20px 0 16px`, M3 Elevation Level 1 (`box-shadow` + `surface-container-lowest` or `primary-container` fill).
  - Example labels: `+ New Announcement`, `+ Donate`, or `+ Book Space` (based on user role).
- **Navigation Items:**
  - Height: `48px` (compact Workspace density: `40px`–`48px`), pill-shaped active indicator (`border-radius: 24px`).
  - **Inactive state:** `on-surface-variant` icon (`FILL 0`) and text (`Label Large`, `14px`, medium weight).
  - **Active state:** `secondary-container` pill background, `on-secondary-container` text (`font-weight: 600`) and filled icon (`FILL 1`).

### 3.3 Cards, Lists & Workspace Content
- **Main Canvas Container:** `background: var(--md-sys-color-surface)`, `border-radius: 16px`, `margin: 0 16px 16px 0` on desktop.
- **M3 Cards:** Use **Outlined** (`1px solid var(--md-sys-color-outline-variant)`) or **Filled** (`var(--md-sys-color-surface-container-low)`) cards with `border-radius: 12px` for Prayer Times, Upcoming Events, and Community Notices. Avoid heavy drop shadows on resting cards.
- **Data Tables / Schedules (e.g., Prayer Times, Donation Logs):**
  - Follow Google Drive/Sheets list density: `48px` row height, `1px` hairline dividers (`outline-variant`), hover state layer (`8%` opacity), and inline hover actions on the right side of the row.
  - Always apply `font-variant-numeric: tabular-nums` to all times and currency values so columns align cleanly.

### 3.4 Buttons & Chips
- **Primary CTA:** M3 Filled Button (`border-radius: 20px`, `height: 40px`, `primary` fill, `on-primary` text).
- **Secondary Action:** M3 Filled Tonal Button (`secondary-container` fill) or Outlined Button (`1px solid outline`).
- **Tertiary / Subtle Action:** M3 Text Button (`primary` text, no border/fill).
- **Filter Chips:** `height: 32px`, `border-radius: 8px` (e.g., filtering events by `Jumu'ah`, `Youth`, `Education`, `Sisters`, `Community`).

---

## 4. Design Tokens (M3 Color, Typography, Shape & Motion)

### 4.1 Color System (CSS Custom Properties)
Below is an M3-compliant tonal token set using a calm, authoritative **Deep Emerald / Teal** seed (`#006B5B`) that fits a Masjid community platform while maintaining Google Workspace's crisp, airy neutrality. *(If strict Google Workspace Blue is preferred, swap the primary seed to `#0B57D0`.)*

```css
:root {
  /* Primary Brand Palette (Emerald Seed) */
  --md-sys-color-primary: #006B5B;
  --md-sys-color-on-primary: #FFFFFF;
  --md-sys-color-primary-container: #9CF2DF;
  --md-sys-color-on-primary-container: #00201A;

  /* Secondary Palette (Navigation Active Pills & Tonal Controls) */
  --md-sys-color-secondary: #4A635D;
  --md-sys-color-on-secondary: #FFFFFF;
  --md-sys-color-secondary-container: #CDE8E0;
  --md-sys-color-on-secondary-container: #06201B;

  /* Surfaces (Google Workspace Tonal Hierarchy) */
  --md-sys-color-surface: #FFFFFF;                  /* Main content canvas */
  --md-sys-color-surface-container-lowest: #FFFFFF; /* Elevated FAB / active search */
  --md-sys-color-surface-container-low: #F4F7F6;    /* Outer Workspace shell (Top bar + Nav) */
  --md-sys-color-surface-container: #ECF1EF;        /* Cards / secondary panels */
  --md-sys-color-surface-container-high: #E5ECEA;   /* Resting Search bar pill */
  --md-sys-color-surface-container-highest: #DFE6E4;

  /* Text & Outlines */
  --md-sys-color-on-surface: #171D1B;
  --md-sys-color-on-surface-variant: #3F4946;
  --md-sys-color-outline: #6F7976;
  --md-sys-color-outline-variant: #BEC9C5;

  /* Semantic Status */
  --md-sys-color-error: #BA1A1A;
  --md-sys-color-on-error: #FFFFFF;

  /* Shape Scale */
  --md-sys-shape-corner-small: 8px;       /* Chips, tooltips */
  --md-sys-shape-corner-medium: 12px;     /* Cards, dialogs */
  --md-sys-shape-corner-large: 16px;      /* Workspace canvas, FABs */
  --md-sys-shape-corner-extra-large: 28px;/* Search bar, modals */
  --md-sys-shape-corner-full: 9999px;     /* Buttons, pills, avatars */

  /* Motion (M3 Emphasized Easing) */
  --md-sys-motion-easing-emphasized: cubic-bezier(0.2, 0.0, 0.0, 1.0);
  --md-sys-motion-duration-short: 150ms;
  --md-sys-motion-duration-medium: 300ms;
}

[data-theme="dark"] {
  --md-sys-color-primary: #80D5C3;
  --md-sys-color-on-primary: #00382F;
  --md-sys-color-primary-container: #005144;
  --md-sys-color-on-primary-container: #9CF2DF;

  --md-sys-color-secondary: #B1CCC4;
  --md-sys-color-on-secondary: #1D352F;
  --md-sys-color-secondary-container: #334B46;
  --md-sys-color-on-secondary-container: #CDE8E0;

  --md-sys-color-surface: #111413;
  --md-sys-color-surface-container-lowest: #0C0F0E;
  --md-sys-color-surface-container-low: #191C1B;
  --md-sys-color-surface-container: #1D201F;
  --md-sys-color-surface-container-high: #272B2A;
  --md-sys-color-surface-container-highest: #323634;

  --md-sys-color-on-surface: #E1E3E1;
  --md-sys-color-on-surface-variant: #BEC9C5;
  --md-sys-color-outline: #89938F;
  --md-sys-color-outline-variant: #3F4946;
}
```

### 4.2 Typography & Iconography
- **UI Font Stack:** `'Google Sans', 'Plus Jakarta Sans', 'Roboto', system-ui, sans-serif` for Display/Headlines/Titles; `'Roboto', system-ui, sans-serif` for Body/Labels.
- **Arabic / RTL Font Stack:** `'IBM Plex Sans Arabic', 'Noto Naskh Arabic', sans-serif` for Arabic script content (`dir="rtl"` on localized blocks).
- **Icons:** Load **Material Symbols Outlined** (`opsz=24`, `wght=400`, `GRAD=0`, `FILL=0..1`).
  - Use `font-variation-settings: 'FILL' 1;` exclusively for **active/selected** navigation items and toggled states.
  - Required starter icons: `mosque`, `search`, `menu`, `tune`, `notifications`, `calendar_month`, `schedule`, `volunteer_activism`, `groups`, `campaign`, `settings`, `dark_mode`.

### 4.3 M3 State Layers (Interaction Feedback)
Never change raw opacity of the whole button; apply an overlay state layer using `color-mix()` or a pseudo-element:
- **Hover:** `8%` opacity of the content color (`on-surface` or `primary`).
- **Focus:** `10%` opacity + visible `2px solid var(--md-sys-color-primary)` focus ring (`outline-offset: 2px`).
- **Pressed / Active:** `12%` opacity.
- **Disabled:** Container at `12%` `on-surface`, text/icon at `38%` `on-surface`.

---

## 5. Accessibility (a11y) & Engineering Checklist

- [ ] **Landmarks:** Wrap the Top Bar in `<header>`, Navigation in `<nav aria-label="Main navigation">`, Search in `<search>` (or `role="search"`), and workspace content in `<main>`.
- [ ] **Touch Targets:** Ensure all clickable icons (`menu`, `search`, `notifications`, `settings`) have a minimum interactive area of `48×48px` on touch devices (`40×40px` minimum on desktop).
- [ ] **Keyboard Navigation:**
  - `/` focuses the global search bar.
  - `Esc` clears/closes search popovers, modals, and drawers.
  - `Tab` / `Shift+Tab` moves logically across Header → Drawer → Main Canvas.
- [ ] **Contrast Verification:** Verify all text meets WCAG 2.1 AA (`≥ 4.5:1` for body text, `≥ 3:1` for large text and UI borders) in both Light and Dark themes.
- [ ] **Reduced Motion:** Wrap all drawer/panel transitions in `@media (prefers-reduced-motion: no-preference)`.
- [ ] **RTL Readiness:** Use CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`) instead of `left`/`right` so the layout mirrors cleanly if Arabic/Urdu localization is enabled.

---

## 6. Recommended Tech Stack & Implementation Notes

- **Official M3 Web Components:** `@material/web` (Google's official Material 3 Web Components library) or **MUI v6+ / Angular Material (M3)** depending on your frontend framework.
- **Tailwind CSS Users:** Map the CSS custom properties in Section 4.1 directly into `tailwind.config` / `@theme` so developers use semantic utilities like `bg-surface-container-low` and `text-on-surface-variant` instead of hardcoded hex values.