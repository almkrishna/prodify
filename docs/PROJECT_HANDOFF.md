# Prodify Project Handoff

Version 1.1 — 2026-10-18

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

Version 1.1 is a complete, tested, production-ready web application:

| Area | Status |
| --- | --- |
| Public landing page (shader hero) | done |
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
| Tests: 33 backend, 8 frontend unit, end-to-end at 3 viewports | done, all green |
| Documentation | complete (see `docs/README.md`) |

Not implemented (deliberately, see §6): refresh tokens, email verification/password reset, httpOnly cookie auth, 2FA, private GitHub repos, WakaTime, team features, light theme.

---

# 2. Architecture

## Repository layout

```
/                      React 19 + Vite 8 + TypeScript 6 frontend
  src/app              App, providers, router
  src/core             api (httpClient, unwrap), config, constants (queryKeys), lib (echarts, theme), storage
  src/shared           components (AppLayout, PageHeader, MetricCard, EmptyState, Banner, EChart, Logo), lib/format, types
  src/features/<name>  auth, landing, dashboard, activities, review, analytics, goals, settings
  scripts/e2e.mjs      Playwright end-to-end script
  public/favicon.svg   logo mark
backend/               FastAPI + SQLAlchemy 2 + Alembic
  app/core             config, database, dependencies, security, middleware, logging
  app/shared           consistency, dates, progress, schemas
  app/modules/<name>   auth, activities, coding_details, dashboard, goals, analytics, review, integrations, settings
  alembic/versions     0001–0006
  tests/               pytest suite (SQLite in memory)
docs/                  all documentation and screenshots
```

Each feature folder owns its `types`, `services`, `components`, `pages` (frontend) or `models`, `schemas`, `repository`, `service`, `router` (backend). Cross-feature imports go through `src/shared` / `app/shared`.

## Backend flow

Router → Service → Repository → Database. Routers validate and translate; services hold rules; repositories hold queries. Services receive the full `User` where the user's time zone or preferences matter (`DashboardService`, `ReviewService`, `GitHubIntegrationService`, `SettingsService`).

## Database

Six tables: `users`, `activities`, `coding_details`, `goals`, `activity_reviews`, `alembic_version`.

New columns in 1.1: `users.weekly_target_days`, `users.github_username`; `activities.takeaway`, `activities.source`, `activities.external_ref`. New table `activity_reviews` (activity_id, stage_days, recall_rating, reviewed_at; unique per activity+stage).

Primary keys use `BigInteger().with_variant(Integer, "sqlite")` so autoincrement works on both engines. Migrations that alter columns use `op.batch_alter_table` (no-op on MySQL, table rebuild on SQLite).

Still true: no derived values are stored. Streaks, consistency, goal progress, chart data and suggestions are computed on request.

## Frontend data

TanStack Query owns server state. `src/core/constants/queryKeys.ts` lists every key, and `activityDependentKeys` is invalidated after any activity mutation so dashboard, review, analytics, goals and GitHub suggestions stay consistent. `AuthContext` holds the user; it exposes `updateUser` and `applyToken` for Settings.

The HTTP client dispatches a `prodify:session-expired` event on any 401 from a protected call; `AuthProvider` clears state and the router sends the user to `/login`.

---

# 3. Feature notes (what is non-obvious)

- **Consistency statuses** are strict: `at_risk` means zero slack (needed == days remaining). There is no "grace day" concept any more; the kindness is in the copy and in letting users lower the target.
- **Recall prompts** show one stage per activity at a time and skip stages more than 14 days overdue. Answers are stored but do not yet change the schedule.
- **GitHub suggestions** never set a duration. The form opens with the first and last push time; if there was one push, end = start + 30 minutes. The user is expected to fix it.
- **Quick log and timer defaults** come from `GET /activities/defaults` (last session per type). The timer persists in `localStorage` under `prodify.timer.v1` and survives reloads.
- **Password change** returns a new token because the old one is invalid the moment the hash changes. Settings applies it immediately.
- **"Today"** is always derived from `users.timezone`, which is captured from the browser at registration (fallback UTC). Tests must use `tests/helpers.app_today()` rather than `date.today()`, otherwise they fail whenever the server clock and UTC are on different calendar days. Activity dates more than one day in the future are rejected (one day of slack for time-zone edges).
- **Charts**: `EChart` wraps `echarts/core` with only the needed modules registered. If you add a chart type, register it in `src/core/lib/echarts.ts` or it will render nothing.
- **Landing page** is the only place `framer-motion` and `@paper-design/shaders-react` are used. Keep it that way; they are heavy.

---

# 4. Quality gates

All green at handoff:

```
backend:  ruff check app tests alembic   -> clean
          ruff format --check            -> clean
          pytest                         -> 34 passed
frontend: npm run typecheck              -> clean
          npm run lint                   -> clean (one file-level oxlint disable for the route table)
          npm run test                   -> 11 passed
          npm run build                  -> ok, largest chunk (ECharts) 206 KB gzipped, lazy
          npm run test:e2e               -> all checks at 390 / 820 / 1440 px, 0 console errors
          npm audit                      -> 0 vulnerabilities
migrations: alembic upgrade head / downgrade -1 / upgrade head on fresh SQLite -> ok
```

Run `npm run check` and `pytest` before every change set; run the end-to-end script before a release.

---

# 5. Environment and operations

- Local development needs nothing but Node and Python: the backend defaults to SQLite (`backend/prodify.db`). See `12_Setup_Guide.md`.
- Production targets MySQL 8 behind a reverse proxy. See `18_Deployment_Guide.md`.
- Secrets: `JWT_SECRET_KEY` must be set in production; the app will not start otherwise.
- The repository folder has an empty `.git` directory and no commit history. Run `git init` (or `rm -rf .git && git init`) and make an initial commit before collaborating; `.gitignore` already excludes `node_modules`, `.venv`, `dist`, local `.db` files and `.env`.

---

# 6. Recommended next work

Ordered by user value per effort:

1. **Adaptive recall intervals** — use `recall_rating` to shorten or lengthen the next stage (data is already stored).
2. **httpOnly cookie sessions + refresh tokens** — removes the `localStorage` token risk and the 60-minute sign-out.
3. **Password reset by email** — the only account-recovery path today is manual.
4. **PWA manifest + install prompt** — logging happens on phones; the UI is already responsive.
5. **Landing page sections** — the spec in `08_Landing_Page.md` lists Features, How it works, CTA and footer; only the hero exists.
6. **WakaTime import** — same "suggest, confirm" pattern as GitHub but with real durations.
7. **Shared rate limiter** — Redis-backed, if the API runs with more than one worker or instance.
8. **Light theme** — tokens are in place; `theme_preference` is stored but the UI is dark-only.

---

# 7. Things that bit us (so they do not bite you)

- `tzdata` is required on Windows for any `ZoneInfo` lookup, including `UTC`. It is in `requirements.txt`; `resolve_timezone()` also special-cases UTC.
- `cryptography` is required by PyMySQL for MySQL 8's default auth plugin.
- Importing `tests.conftest` from a test module creates a second module instance and silently breaks dependency overrides. Helpers live in `tests/helpers.py` for that reason.
- `lucide-react` 1.x has no brand icons (no `Github`); use `GitBranch`.
- ECharts option types are not spreadable in TypeScript; the theme objects are plain objects and `EChart` casts on `setOption`.
- A session that crosses local midnight cannot be stored as one record (activities have one date). `sessionWindow()` in `src/shared/lib/format.ts` logs it on the start day and clamps the end to 23:59; use it for anything that derives times from the clock.
- Full-page Playwright screenshots show the sticky header at the current scroll offset; that is a capture artifact, not a layout bug.
