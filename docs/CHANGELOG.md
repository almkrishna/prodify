# Changelog

All notable changes to Prodify. Dates are ISO (YYYY-MM-DD).

## 1.2.0 — 2026-12-31

### Added

- **One command to run everything**: `run.bat` or `npm start` installs, configures, migrates (after a backup), starts both servers on free ports and opens the browser. Options: `--demo`, `--preview`, `--setup-only`, `--no-open`.
- `npm run check` runs every test and check side by side; `npm run test:e2e` now starts its own API and throwaway database.
- **Undo** for deleted sessions and removed coding details; confirmation dialog for goals.
- **Goals** can be limited to a subject and a start date, and show the weekly pace they need next to the pace you have.
- **Recall checks adapt**: remembered moves on, partly asks again within a week, forgot starts over.
- **Analytics**: 12-month and 13-week ranges, totals compared with the period before, ranked subjects that lead to their sessions, a year heatmap, a table view, problems solved per period.
- Timer shown in the header on every page; a stopped session is kept until it is saved, also across a reload.
- Coding fields in the session form, suggestions from words used before, filters kept in the address, sessions grouped by day.
- Sessions renew themselves while the app is in use, for at most 30 days. Signing out reaches other tabs.
- Notice when the device and the account are in different time zones; every IANA zone can be chosen.
- Landing page sections, bottom navigation on phones, toasts, error and not-found pages, app icons and manifest.
- `python -m app.cli`: `seed-demo`, `reset-password`, `backup`.

### Changed

- Charts use thin stacked bars on one axis in a palette checked for colour blindness; pies became ranked bars. The chart library loads after the page itself.
- The weekly review compares with the same weekday last week, so a Tuesday is not measured against a full week.
- Styles moved into CSS layers. Unlayered rules used to override Tailwind on the landing page.
- The landing animation stops when scrolled out of view or when reduced motion is on.

### Fixed

- A recall check answered late came back immediately; the next one now waits its full gap.
- A prefilled session name could arrive while typing and end up glued to the text.
- A session logged while the list was still loading did not show up until a reload.
- "SQL" and "sql" were counted as different subjects.
- A server outage signed people out; the token is now kept and the app offers to retry.
- Every Vitest file failed when the terminal's folder path started with a lowercase drive letter.
- Many smaller backend errors, each with a regression test in `backend/tests/test_regressions.py`.

### Security

- PyJWT, Starlette and python-dotenv updated for published advisories; `npm audit` and `pip-audit` report nothing.
- The start script replaces the placeholder JWT secret with a random one.

## 1.1.0 — 2026-10-18

### Added

- **Landing page**: shader hero (Paper Shaders + framer-motion) rebranded to Prodify; `/` is now public, signed-in users are redirected to the dashboard.
- **Weekly consistency target** (1–7 days, default 5) with statuses achieved / on track / at risk / missed and a "weeks on target" streak. Replaces the daily streak as the primary signal; the daily streak remains as a secondary metric.
- **Improve page** (`/review`): week-over-week comparison, up to six data-driven suggestions with actions, this week's takeaways.
- **Takeaways and recall checks**: optional one-line takeaway per session, resurfaced after 3, 7 and 30 days; answers stored in `activity_reviews`; due-count badge in navigation and dashboard banner.
- **Focus timer** with pause/resume, persisted in `localStorage` across reloads; stopping opens a prefilled form.
- **Quick log**: type, name, duration chip, optional takeaway; prefilled from the last session of that type (`GET /activities/defaults`).
- **GitHub import**: suggestions from public push events, grouped by repository and day, deduplicated by `external_ref`; user confirms times.
- **Settings page**: consistency target, time zone, GitHub username, profile, password, JSON and CSV export, account deletion.
- **CSV export** endpoint with formula-injection neutralisation.
- Pagination on the activities timeline; delete confirmations; relative dates.
- Auto sign-in after registration; the browser time zone is captured at sign-up so "today" is correct from the first session.
- Backend test suite (34 tests), frontend unit tests (11, Vitest), end-to-end browser test at three viewports (`scripts/e2e.mjs`).
- Documentation: setup, testing, security, feature spec, GitHub integration, design system, deployment, API reference, research notes, this changelog.

### Changed

- **Design system**: CSS tokens, cyan/orange semantic palette (study/coding), shared `AppLayout`, `PageHeader`, `MetricCard`, `EmptyState`, `Banner`, `EChart`; responsive at 390/820/1440 px; reduced-motion support.
- Dashboard: seven-day chart always shows seven days (zeros filled), "today" uses the user's time zone.
- ECharts upgraded to 6.1 and tree-shaken via `echarts/core`; `echarts-for-react` removed. Chart chunk 343 KB → 206 KB gzipped.
- Backend defaults to SQLite for local development; MySQL remains the production target. Migrations run on both (batch mode, integer key variant).
- Uniform JSON error envelope for HTTP and validation errors.
- `README.md` rewritten; `PROJECT_HANDOFF.md` updated.

### Security

- Rate limiting on login, register, password change and account deletion.
- Security headers on every response; HSTS in production.
- JWT carries a password-hash fingerprint; password change invalidates all older tokens and returns a new one.
- Production start-up refuses the default or a short `JWT_SECRET_KEY`.
- Password strength rule (letters plus numbers/symbols).
- Strict validation of `external_ref` and GitHub usernames; GitHub calls pinned to one host with timeout and no redirects.
- Optional `ALLOWED_HOSTS`; CORS narrowed to needed methods and headers.
- `npm audit`: 7 vulnerabilities → 0 (axios, react-router, postcss, nanoid, source-map-js, echarts).
- Frontend clears the token and state on any 401.

### Fixed

- MySQL 8 connections failed without the `cryptography` package; added to requirements.
- Windows virtual environments lacked `tzdata`, breaking every time-zone lookup; added and made UTC resolution independent of it.
- `index.html` referenced a non-existent `main.jsx`; favicon was missing.
- Migrations 0001–0005 could not run on SQLite (BIGINT primary keys, `ALTER COLUMN`).
- Timer and quick log produced an invalid session (end before start) when used just after midnight; sessions that cross midnight are now logged on the start day and clamped at 23:59 (`sessionWindow`).

## 1.0.0 — 2026-07-06

Initial foundation: authentication, activities, coding details, dashboard, goals, analytics.
