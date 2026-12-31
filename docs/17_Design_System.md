# Prodify

# Design System

Version 1.1 (2026-10-18)

---

# Purpose

The landing page sets the visual language: black, cyan, orange, glass surfaces, pill buttons, restrained motion. This document describes how the application UI follows it so that new screens look like they belong.

Screenshots of the current state are in `docs/screenshots/`.

---

# Tokens

All colours, radii and shadows are CSS custom properties declared on `:root` in `src/index.css`. Components never hardcode hex values.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#050507` | page background |
| `--surface` / `--surface-2` / `--surface-3` | `#101115` / `#16171c` / `#1d1e24` | cards, nested cards |
| `--border` / `--border-strong` | white 8% / 14% | hairlines |
| `--text` / `--muted` / `--faint` | `#f4f4f5` / `#a1a1aa` / `#71717a` | text hierarchy |
| `--accent` / `--accent-strong` | `#06b6d4` / `#22d3ee` | primary cyan |
| `--accent-2` / `--accent-2-strong` | `#f97316` / `#fb923c` | orange |
| `--study` / `--coding` | cyan / orange | **semantic**: study is always cyan, coding is always orange, in pills, borders, charts |
| `--success` / `--warning` / `--danger` | `#34d399` / `#fbbf24` / `#f87171` | states |
| `--gradient` | cyan → orange 135° | primary buttons, active cells, avatar |
| `--radius` / `--radius-sm` / `--radius-pill` | 14px / 10px / 999px | cards / inputs / buttons & chips |

Chart fills are darker (`chartColors` in `src/core/lib/echartsTheme.ts`: study `#06a3c4`, coding `#ea6a1a`): that pair passes the contrast and colour-blindness checks as large areas on `--surface`, the text colours do not.

All app styles sit in `@layer components`, so Tailwind utilities on the landing page win. Do not name a class after a Tailwind utility: `.ring` and `.grid` both caused bugs.

---

# Typography

Inter with system fallbacks. Headings use tight letter-spacing (`-0.01em`). Page titles are `clamp(1.7rem, 4vw, 2.5rem)`. Eyebrow labels are 0.72rem uppercase cyan with `0.14em` tracking.

---

# Layout

- `AppLayout` provides a sticky, blurred top navigation (logo, six links, user chip, logout) and a `max-width: 1180px` main column with fluid gutters `clamp(16px, 4vw, 32px)`.
- Pages start with `PageHeader` (eyebrow, title, subtitle, actions).
- Content lives in `.panel` cards. Grids use `.grid`, `.grid-metrics` (auto-fit, min 150px), `.dashboard-layout`, `.analytics-layout`, `.settings-layout`.

## Breakpoints

| Width | Changes |
| --- | --- |
| ≤ 1024px | two-column layouts collapse to one; settings nav becomes a wrap row |
| ≤ 768px | nav links move to a scrollable row under the brand; user name hidden; forms single-column; timeline time becomes inline |
| ≤ 520px | toolbar single column; primary buttons full-width; metric grid two columns |

Every page is verified at 390, 820 and 1440 px by the end-to-end script, including a horizontal-overflow check.

---

# Components (`src/shared/components/`)

| Component | Purpose |
| --- | --- |
| `Logo` | SVG "P" mark with gradient; same geometry as `public/favicon.svg` |
| `AppLayout` | shell and navigation, shows the due-review badge on Improve |
| `PageHeader` | consistent page intro |
| `MetricCard` | icon, label, value, optional hint; `tone` of default/coding/success/warning |
| `EmptyState` | dashed box with optional title, description and action |
| `Banner` | status strip in warning/danger/info |
| `useToast` | short feedback, with an optional Undo action |
| `ConfirmDialog` | only for what cannot be undone |
| `ChipGroup` | radio group that looks like chips; arrow keys work |
| `HoursChart` | study and coding time as stacked bars |
| `EChart` | tree-shaken ECharts wrapper with resize observer |

Feature-specific components live under their feature folder (`ConsistencyCard`, `SessionTimer`, `QuickLogForm`, `GitHubSuggestions`, `ReviewPrompts`, …).

## Buttons and chips

`.btn-primary` (gradient), `.btn-secondary` (glass), `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.icon-button`. Chips (`.chip`, `.chip-study`, `.chip-coding`) act as radio groups and carry `role="radio"` + `aria-checked`.

---

# Motion

- `.page` fades and rises once per route (0.35s).
- Timer uses a pulsing live dot; the auth pages have two slowly drifting gradient blobs (pure CSS, no WebGL).
- `prefers-reduced-motion: reduce` disables all animation and transitions. The landing hero's shader is the only heavy visual and is loaded lazily on `/` only.

---

# Accessibility

- All icon-only buttons have `aria-label`.
- Form fields use real `<label>` elements; inline errors are rendered inside the label.
- Status messages use `role="status"` or `role="alert"`.
- Charts have `role="img"` with an `aria-label`.
- Focus rings are a 2px cyan outline; form fields use `var(--ring)`.
- Contrast: body text `#f4f4f5` on `#050507`; muted `#a1a1aa` passes AA on all surfaces.

---

# Performance

- ECharts is imported from `echarts/core` with only Bar, Grid and Tooltip registered (164 KB gzipped). `EChart` loads it after the page itself. Rankings and the heatmap are plain HTML.
- `framer-motion` and the shader library are only in the landing chunk.
- All routes are lazy; the authenticated shell is ~120 KB gzipped.

---

# Rules

1. New colours go in `:root` first.
2. Study is cyan, coding is orange. Do not reuse those two for anything else.
3. Prefer CSS animation to JS animation inside the app.
4. Every page must render without horizontal scroll at 390 px.
5. Never ship a screen without an empty state and an error state.
