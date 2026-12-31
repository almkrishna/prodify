# Prodify

# Testing Guide

Version 1.1 (2026-10-18)

---

# Purpose

Prodify ships with three layers of automated tests. All three must pass before a change is considered done.

| Layer | Tool | Location | Runtime |
| --- | --- | --- | --- |
| Backend API | pytest + FastAPI TestClient | `backend/tests/` | ~30 s |
| Frontend units | Vitest | `src/**/*.test.ts` | ~1 s |
| End-to-end | Playwright driving Edge/Chrome | `scripts/e2e.mjs` | ~2 min |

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

Coverage (34 tests):

| File | What it proves |
| --- | --- |
| `test_auth.py` | register/login/me, duplicate email, weak password, generic login error, 401 without token, rate limiting (429 after 10 attempts), security headers, token invalidation after password change |
| `test_activities.py` | CRUD and duration calculation, takeaway normalisation, end-before-start and future-date rejection, unique `external_ref` per user, malformed `external_ref` rejection, quick-log defaults, cross-user isolation |
| `test_dashboard_and_consistency.py` | weekly consistency status machine (achieved / on_track / at_risk / missed), weeks-on-target streak, dashboard payload including 7-day chart and due reviews, empty state |
| `test_review.py` | weekly review stats, practice suggestion rule, 3/7/30 recall schedule, stage progression, duplicate review conflict, rejection without takeaway, invalid stage |
| `test_settings_and_integrations.py` | preferences validation (timezone, target 1..7, GitHub username), JSON and CSV export with formula-injection neutralisation, account deletion confirmation, GitHub suggestion grouping and dedupe with a mocked HTTP client, GitHub error translation |
| `test_goals_and_analytics.py` | goal progress derived from activities, analytics endpoint shapes |

Add a test whenever you add an endpoint or a rule in `ReviewService`.

---

# 2. Frontend unit tests

```powershell
npm run test
```

Vitest runs in a Node environment (configured in `vite.config.js`). Pure helpers live in `src/shared/lib/` and are the natural home for unit tests: formatting, date maths, percent change. Component rendering is covered by the end-to-end layer rather than a DOM simulator.

---

# 3. End-to-end tests

The script boots nothing itself; it drives whatever is running.

```powershell
# terminal 1 — backend on a throwaway database
cd backend
$env:DATABASE_URL = "sqlite:///./e2e.db"
$env:CORS_ORIGINS = "http://127.0.0.1:4173,http://localhost:4173"
$env:AUTH_RATE_LIMIT_ATTEMPTS = "200"
alembic upgrade head
uvicorn app.main:app --port 8000

# terminal 2 — production build served by Vite preview
npm run build
npx vite preview --port 4173 --strictPort --host 127.0.0.1

# terminal 3
npm run test:e2e
```

What it does:

1. Seeds a fresh user and realistic sessions through the API (study and coding, takeaways, coding details, a goal), then asserts dashboard, weekly review, CSV export and security headers.
2. Launches Microsoft Edge headless (falls back to Chrome). No browser download is required.
3. For each viewport — phone 390×844, tablet 820×1180, desktop 1440×900 — it walks the real UI: landing, login, dashboard, quick log, timer start/stop/save, recall prompt answer, analytics charts, goals, settings (change target, export CSV download), back to dashboard, logout.
4. Checks for horizontal overflow on landing and dashboard and fails on any console or page error.
5. Writes full-page screenshots to `e2e-screenshots/` (or `--shots <dir>`).

Flags: `--api`, `--web`, `--shots`.

---

# 4. Static checks

```powershell
npm run typecheck     # tsc --noEmit
npm run lint          # oxlint
cd backend; ruff check app tests alembic; ruff format --check app tests alembic
```

`npm run check` chains typecheck, lint, unit tests and build.

---

# 5. Manual checklist before a release

- [ ] Backend `pytest` green
- [ ] `npm run check` green
- [ ] `npm run test:e2e` green at all three viewports
- [ ] `npm audit` reports 0 vulnerabilities
- [ ] `alembic upgrade head` and `alembic downgrade -1` both succeed on a fresh database
- [ ] `JWT_SECRET_KEY` is not the default in the target environment
