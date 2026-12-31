# Prodify

# Testing Guide

Version 1.2 (2026-12-31)

---

# Purpose

Prodify ships with three layers of automated tests. All three must pass before a change is considered done. `npm run check -- --e2e` runs everything.

| Layer | Tool | Location | Runtime |
| --- | --- | --- | --- |
| Backend API | pytest + FastAPI TestClient | `backend/tests/` | ~30 s |
| Frontend units | Vitest | `src/**/*.test.ts` | ~1 s |
| End-to-end | Playwright driving Edge/Chrome | `scripts/e2e.mjs` | ~1 min |

---

# 1. Backend tests

```powershell
cd backend
.\.venv\Scripts\activate
pytest
```

Design:

- `tests/conftest.py` overrides the `database_session` dependency with an in-memory SQLite engine (`StaticPool`), so no database server is needed and tests are hermetic.
- Tables are dropped and recreated before every test; the in-process rate limiter is reset too.
- `tests/helpers.py` holds payload builders. Keep helpers out of `conftest.py`: importing `conftest` from a test module creates a second copy and breaks the dependency override.

Coverage (one file per area):

| File | What it proves |
| --- | --- |
| `test_auth.py` | register/login/me, duplicate email, weak password, generic login error, 401 without token, rate limiting (429 after 10 attempts), security headers, token invalidation after password change |
| `test_activities.py` | CRUD and duration calculation, takeaway normalisation, end-before-start and future-date rejection, unique `external_ref` per user, malformed `external_ref` rejection, quick-log defaults, cross-user isolation |
| `test_dashboard_and_consistency.py` | weekly consistency status machine (achieved / on_track / at_risk / missed), weeks-on-target streak, dashboard payload including 7-day chart and due reviews, empty state |
| `test_review.py` | weekly review stats, practice suggestion rule, 3/7/30 recall schedule, stage progression, duplicate review conflict, rejection without takeaway, invalid stage |
| `test_settings_and_integrations.py` | preferences validation (timezone, target 1..7, GitHub username), JSON and CSV export with formula-injection neutralisation, account deletion confirmation, GitHub suggestion grouping and dedupe with a mocked HTTP client, GitHub error translation |
| `test_goals_and_analytics.py` | goal progress derived from activities, analytics endpoint shapes |
| `test_schedules_and_periods.py` | pure date logic: recall ladder, analytics ranges, streaks |
| `test_v12_features.py` | token renewal, undo, goal scope and pace, vocabulary |
| `test_regressions.py` | one test per bug fixed in 1.2 |
| `test_migrations.py` | migrations match the models, up and down |
| `test_cli.py` | demo data, password reset, backup |

Add a test whenever you add an endpoint or a rule in `ReviewService`.

---

# 2. Frontend unit tests

```powershell
npm run test
```

The script starts Vitest through `scripts/vitest.mjs`: on Windows, a folder path with a lowercase drive letter otherwise makes every file fail.

Vitest runs in a Node environment (configured in `vite.config.js`). Pure helpers live in `src/shared/lib/` and are the natural home for unit tests: formatting, date maths, percent change. Component rendering is covered by the end-to-end layer rather than a DOM simulator.

---

# 3. End-to-end tests

```powershell
npm run test:e2e
npm run test:e2e -- --shots shots     # keep full-page screenshots
npm run test:e2e -- --api http://127.0.0.1:8000/api/v1 --web http://127.0.0.1:4173
```

Without `--api` and `--web` the script builds the app, starts it on free ports with an empty database in a temporary folder, and removes everything afterwards. It drives Microsoft Edge, or Chrome when Edge is missing; no browser is downloaded.

Phone (390×844), tablet (820×1180) and desktop (1440×900) run side by side, each with its own account. Each one covers:

1. Landing, a wrong password, signing in, and returning to the page that asked for it.
2. Quick log, delete with Undo, and a timer that survives another page and two reloads.
3. Filters in the address, answering a recall check, analytics ranges, table view and heatmap.
4. Creating and deleting a goal, changing the weekly target, the CSV export, signing out.
5. On every page: nothing sticks out sideways, and the console holds no errors.

---

# 4. Static checks

```powershell
npm run typecheck     # tsc --noEmit
npm run lint          # oxlint
cd backend; ruff check app tests alembic; ruff format --check app tests alembic
```

`npm run check` runs all of these plus the unit tests, pytest and the build in parallel.

---

# 5. Manual checklist before a release

- [ ] Backend `pytest` green
- [ ] `npm run check` green
- [ ] `npm run test:e2e` green at all three viewports
- [ ] `npm audit` reports 0 vulnerabilities
- [ ] `alembic upgrade head` and `alembic downgrade -1` both succeed on a fresh database
- [ ] `JWT_SECRET_KEY` is not the default in the target environment
