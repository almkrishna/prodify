# Prodify Project Handoff

Version 1.2 — 2026-12-31

This is the engineering transition record for the next engineer or AI model continuing Prodify. It reflects the actual implementation state and should be read before making code changes.

The numbered documents in `docs/` remain the product source of truth. Where an older document (for example `04_API_Specification.md` or `06_Frontend_Architecture.md`) conflicts with this handoff or with `19_API_Reference.md`, the newer document wins.

Read in this order: this file → `12_Setup_Guide.md` → `15_Consistency_Review_Recall_Spec.md` → `17_Design_System.md` → `14_Security.md` → `13_Testing_Guide.md`.

---

# 1. Executive summary

## What Prodify is

A browser-based Personal Productivity Intelligence Platform for people learning to code and studying on their own. Users log study and coding sessions; Prodify turns the raw records into consistency signals, analytics, a weekly review with concrete next steps, and recall checks on what they learned.

Philosophy: **Track. Analyze. Improve.** Every feature must help answer "Am I improving?"

Rules that still apply: logging comes first; store raw data, never derived analytics; never show fake numbers; reward consistency over intensity.

## Current state

Version 1.2 is a complete, tested web application. `CHANGELOG.md` lists what each version added:

| Area | Status |
| --- | --- |
| Public landing page (hero, features, live preview, steps, call to action) | done |
| Email/password auth with hardened JWTs | done |
| Activities: timer, quick log, full form, takeaways, filters, pagination | done |
| Coding details | done |
| GitHub import (public pushes → confirmable sessions) | done |
| Dashboard: weekly consistency, today, 7-day chart, recent, due recall checks | done |
| Improve: weekly review, suggestions, recall prompts | done |
| Analytics: trends, distributions, heatmap, insights | done |
| Goals with derived progress | done |
| Settings: target, time zone, GitHub, profile, password, export JSON/CSV, delete | done |
| Security hardening (rate limits, headers, token invalidation, prod guards) | done |
| Tests: backend, frontend units, browser tests at 3 screen sizes | done, all green |
| Documentation | complete (see `docs/README.md`) |

Not implemented (deliberately, see §6): email verification, password reset by email (`app.cli reset-password` exists), httpOnly cookie auth, 2FA, private GitHub repos, WakaTime, team features, light theme.

---

# 2. Architecture

## Repository layout

```
/                      React 19 + Vite 8 + TypeScript 6 frontend
  src/app              App, providers, router
  src/core             api (httpClient, unwrap), config, constants (queryKeys), lib (echarts, theme), storage
  src/shared           components (AppLayout, PageHeader, MetricCard, EmptyState, Banner, EChart, Logo), lib/format, types
  src/features/<name>  auth, landing, dashboard, activities, review, analytics, goals, settings
  scripts              run.mjs (npm start), check.mjs, e2e.mjs, vitest.mjs; shared parts in lib/
  public               logo, app icons, manifest
run.bat                starts everything on Windows
backend/               FastAPI + SQLAlchemy 2 + Alembic
  app/core             config, database, dependencies, security, middleware, logging
  app/shared           consistency, dates, progress, schemas
  app/modules/<name>   auth, activities, coding_details, dashboard, goals, analytics, review, integrations, settings
  app/cli.py           seed-demo, reset-password, backup
  alembic/versions     0001–0007
  tests/               pytest suite (SQLite in memory)
docs/                  all documentation and screenshots
```

Each feature folder owns its `types`, `services`, `components`, `pages` (frontend) or `models`, `schemas`, `repository`, `service`, `router` (backend). Cross-feature imports go through `src/shared` / `app/shared`.

## Backend flow

Router → Service → Repository → Database. Routers validate and translate; services hold rules; repositories hold queries. Services receive the full `User` where the user's time zone or preferences matter (`DashboardService`, `ReviewService`, `GitHubIntegrationService`, `SettingsService`).

## Database

Six tables: `users`, `activities`, `coding_details`, `goals`, `activity_reviews`, `alembic_version`.

New columns in 1.1: `users.weekly_target_days`, `users.github_username`; `activities.takeaway`, `activities.source`, `activities.external_ref`. New table `activity_reviews` (activity_id, stage_days, recall_rating, reviewed_at). Added in 1.2: `goals.subject` and `goals.start_date`; a recall stage may be answered more than once.

Primary keys use `BigInteger().with_variant(Integer, "sqlite")` so autoincrement works on both engines. Migrations that alter columns use `op.batch_alter_table` (no-op on MySQL, table rebuild on SQLite).

Still true: no derived values are stored. Streaks, consistency, goal progress, chart data and suggestions are computed on request.

## Frontend data

TanStack Query owns server state. `src/core/constants/queryKeys.ts` lists every key, and `activityDependentKeys` is invalidated after any activity mutation so dashboard, review, analytics, goals and GitHub suggestions stay consistent. `AuthContext` holds the user; it exposes `updateUser` and `applyToken` for Settings.

The HTTP client dispatches a `prodify:session-expired` event on any 401 from a protected call; `AuthProvider` clears state and the router sends the user to `/login`.

---

# 3. Feature notes (what is non-obvious)

- **Consistency statuses** are strict: `at_risk` means zero slack (needed == days remaining). There is no "grace day" concept any more; the kindness is in the copy and in letting users lower the target.
- **Recall prompts** show one stage per activity at a time and skip stages more than 14 days overdue. The answer sets the next date; the rules live in `app/modules/review/schedule.py`.
- **GitHub suggestions** never set a duration. The form opens with the first and last push time; if there was one push, end = start + 30 minutes. The user is expected to fix it.
- **Quick log and timer defaults** come from `GET /activities/defaults` (last session per type). The timer persists in `localStorage` per account (`prodify.timer.v2.<user id>`), together with a stopped session that is not saved yet.
- **Password change** returns a new token because the old one is invalid the moment the hash changes. Settings applies it immediately.
- **"Today"** is always derived from `users.timezone`, which is captured from the browser at registration (fallback UTC). Tests must use `tests/helpers.app_today()` rather than `date.today()`, otherwise they fail whenever the server clock and UTC are on different calendar days. Activity dates more than one day in the future are rejected (one day of slack for time-zone edges).
- **Charts**: `EChart` wraps `echarts/core` with only the needed modules registered. If you add a chart type, register it in `src/core/lib/echarts.ts` or it will render nothing.
- **Landing page** is the only place `framer-motion` and `@paper-design/shaders-react` are used. Keep it that way; they are heavy.

---

# 4. Quality gates

`npm run check -- --e2e` runs all of it: types, lint, formatting, unit tests, build, pytest, ruff and the browser tests. All green at handoff, with `npm audit` and `pip-audit` clean.

Run `npm run check` before every change set and the browser tests before a release.

---

# 5. Environment and operations

- Local development needs nothing but Node and Python: `run.bat` or `npm start` sets up and runs everything on SQLite (`backend/prodify.db`). See `12_Setup_Guide.md`.
- Production targets MySQL 8 behind a reverse proxy. See `18_Deployment_Guide.md`.
- Secrets: `JWT_SECRET_KEY` must be set in production; the app will not start otherwise.

---

# 6. Recommended next work

Ordered by user value per effort:

1. **httpOnly cookie sessions with rotating refresh tokens** — removes the `localStorage` token risk.
2. **Password reset by email** — needs a mail provider; today it is `python -m app.cli reset-password`.
3. **Offline logging** — the manifest exists; a service worker with a small queue would make the phone app work without a connection.
4. **WakaTime import** — same "suggest, confirm" pattern as GitHub but with real durations.
5. **Continuous integration** — run `npm run check -- --e2e` on every push.
6. **Shared rate limiter** — Redis-backed, if the API runs with more than one worker or instance.
7. **Light theme** — tokens are in place; `theme_preference` is stored but the UI is dark-only.

---

# 7. Things that bit us (so they do not bite you)

- `tzdata` is required on Windows for any `ZoneInfo` lookup, including `UTC`. It is in `requirements.txt`; `resolve_timezone()` also special-cases UTC.
- `cryptography` is required by PyMySQL for MySQL 8's default auth plugin.
- Importing `tests.conftest` from a test module creates a second module instance and silently breaks dependency overrides. Helpers live in `tests/helpers.py` for that reason.
- `lucide-react` 1.x has no brand icons (no `Github`); use `GitBranch`.
- ECharts option types are not spreadable in TypeScript; the theme objects are plain objects and `EChart` casts on `setOption`.
- A session that crosses local midnight cannot be stored as one record (activities have one date). `sessionWindow()` in `src/shared/lib/format.ts` logs it on the start day and clamps the end to 23:59; use it for anything that derives times from the clock.
- Full-page Playwright screenshots show the sticky header at the current scroll offset; that is a capture artifact, not a layout bug.
