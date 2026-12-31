# Prodify

# Setup Guide

Version 1.1 (2026-10-18)

---

# Purpose

Get Prodify running locally in under ten minutes, with no external services required.

Prodify has two parts:

- `backend/` — FastAPI + SQLAlchemy + Alembic (Python 3.12+)
- `/` (repository root) — React 19 + Vite + TypeScript frontend

---

# Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 20.19+ or 22.12+ | `npm` ships with it |
| Python | 3.12 or newer | 3.13 is used in development |
| Git | any | optional, for version control |
| MySQL 8 | optional | production database; SQLite is the zero-config default |
| Microsoft Edge or Chrome | any | only needed for the end-to-end test script |

---

# The short way

`run.bat` (Windows) or `npm start` does everything below, skips what is already done, and picks free ports when 8000 or 5173 are taken. `npm start -- --help` lists the options. The rest of this guide is the same setup by hand.

Commands for an existing installation, from `backend/` with the virtual environment active:

| Command | What it does |
| --- | --- |
| `python -m app.cli seed-demo` | demo account with months of data (refused in production) |
| `python -m app.cli reset-password <email>` | sets a new password and signs out every device |
| `python -m app.cli backup` | copies the SQLite database to `backend/backups/`, keeps the last 10 |

---

# 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate            # PowerShell / cmd
pip install -r requirements-dev.txt  # includes pytest
copy .env.example .env
alembic upgrade head                 # creates ./prodify.db (SQLite)
uvicorn app.main:app --reload --port 8000
```

On macOS/Linux use `source .venv/bin/activate` and `cp` instead of `copy`.

Verify:

- `http://127.0.0.1:8000/health` returns `{"status":"ok","service":"prodify","version":"…"}`
- `http://127.0.0.1:8000/docs` shows the OpenAPI UI (only when `DEBUG=true`)

## Environment variables (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_ENV` | `development` | `production` enables strict secret checks and HSTS |
| `DEBUG` | `true` | Enables `/docs`, `/redoc` and the OpenAPI schema |
| `DATABASE_URL` | `sqlite:///./prodify.db` | SQLAlchemy URL. MySQL example below |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins |
| `ALLOWED_HOSTS` | empty | Comma-separated `Host` header allow-list (production) |
| `JWT_SECRET_KEY` | placeholder | Must be random and 32+ characters in production |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Token lifetime |
| `AUTH_RATE_LIMIT_ATTEMPTS` | `10` | Attempts per IP per window on credential endpoints |
| `AUTH_RATE_LIMIT_WINDOW_SECONDS` | `60` | Window for the limiter |
| `GITHUB_API_BASE_URL` | `https://api.github.com` | Only change for tests or a proxy |

## Using MySQL instead of SQLite

```
DATABASE_URL=mysql+pymysql://prodify_user:prodify_password@127.0.0.1:3306/prodify
```

Create the database and user first:

```sql
CREATE DATABASE prodify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'prodify_user'@'localhost' IDENTIFIED BY 'prodify_password';
GRANT ALL PRIVILEGES ON prodify.* TO 'prodify_user'@'localhost';
```

Then run `alembic upgrade head`. The `cryptography` package (already in requirements) is required by MySQL 8's default authentication plugin.

The same migrations run on both engines. Primary keys are `BIGINT` on MySQL and `INTEGER` on SQLite via a SQLAlchemy type variant, and SQLite column changes use Alembic batch mode.

---

# 2. Frontend

```powershell
npm install
copy .env.example .env     # optional; default API URL is http://127.0.0.1:8000/api/v1
npm run dev                # http://localhost:5173
```

Build for production with `npm run build`; the output is in `dist/`.

## Environment variables (root `.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Backend base URL baked into the build |

---

# 3. First run

1. Open `http://localhost:5173`. The landing page is public.
2. Click **Get Started**, create an account, and you are signed in automatically.
3. On **Activities**, start the timer or use **Quick log**.
4. The dashboard, analytics, and weekly review all derive from those records.

---

# 4. Useful commands

| Command | What it does |
| --- | --- |
| `npm start` | installs, migrates and runs everything |
| `npm run check` | all tests, lint, format and build side by side; add `-- --e2e` for the browser tests |
| `npm run test` | Vitest unit tests |
| `npm run test:e2e` | Browser tests; starts its own servers and database |
| `npm run format` | Prettier over the repository |
| `backend: pytest` | Backend test suite (SQLite in memory, no setup) |
| `backend: ruff check app tests alembic` | Lint |
| `backend: ruff format app tests alembic` | Format |
| `backend: alembic revision -m "..."` | New migration (write it by hand; keep SQLite batch mode in mind) |

---

# 5. Troubleshooting

- **`No time zone found with key UTC`** — `tzdata` is missing from the virtual environment. `pip install -r requirements.txt`.
- **`cryptography package is required`** on MySQL — same fix; the package is listed in requirements.
- **`NOT NULL constraint failed: users.id` on SQLite** — the database was created with an old migration. Delete the `.db` file and run `alembic upgrade head` again.
- **CORS errors in the browser** — add the frontend origin (scheme + host + port) to `CORS_ORIGINS`.
- **429 Too Many Attempts** while developing — raise `AUTH_RATE_LIMIT_ATTEMPTS` in `.env`.
