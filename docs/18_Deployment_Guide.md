# Prodify

# Deployment Guide

Version 1.1 (2026-10-18)

---

# Purpose

Run Prodify in production: a static frontend, a Python API behind a reverse proxy, and MySQL 8.

---

# Topology

```
Browser ──HTTPS──> Reverse proxy (nginx / Caddy)
                      ├── /            -> static files from dist/
                      └── /api/v1/*    -> uvicorn (FastAPI) :8000 ──> MySQL 8
```

Serving both from one origin avoids CORS entirely. If you must split origins, set `CORS_ORIGINS` to the exact frontend origin.

---

# 1. Backend

## Environment

```
APP_ENV=production
DEBUG=false
DATABASE_URL=mysql+pymysql://prodify:STRONG_PASSWORD@db-host:3306/prodify
CORS_ORIGINS=https://app.example.com
ALLOWED_HOSTS=api.example.com,app.example.com
JWT_SECRET_KEY=<64 random hex chars; e.g. python -c "import secrets;print(secrets.token_hex(32))">
ACCESS_TOKEN_EXPIRE_MINUTES=60
AUTH_RATE_LIMIT_ATTEMPTS=10
AUTH_RATE_LIMIT_WINDOW_SECONDS=60
```

The application refuses to start in production with the default or a short `JWT_SECRET_KEY`. Docs endpoints are disabled when `DEBUG=false`.

## Install and migrate

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
```

## Run

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --proxy-headers --forwarded-allow-ips="127.0.0.1"
```

`--proxy-headers` makes the rate limiter see the real client IP from `X-Forwarded-For` set by the proxy. Keep the limiter in mind when running more than one process: it is per-process, so effective limits multiply by worker count. Use a Redis-backed limiter for strict limits.

Use a process manager (systemd, supervisord, or a container orchestrator) with restart-on-failure.

## Example systemd unit

```
[Service]
WorkingDirectory=/srv/prodify/backend
EnvironmentFile=/srv/prodify/backend/.env
ExecStart=/srv/prodify/backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --proxy-headers
Restart=always
User=prodify
```

---

# 2. Frontend

```bash
VITE_API_BASE_URL=https://app.example.com/api/v1 npm run build
```

Upload `dist/` to any static host or serve it from the proxy. Because the router uses history mode, every unknown path must fall back to `index.html`.

## nginx example

```
server {
  listen 443 ssl http2;
  server_name app.example.com;

  root /srv/prodify/dist;
  index index.html;

  location /api/ {
    proxy_pass http://127.0.0.1:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location / {
    try_files $uri /index.html;
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header Referrer-Policy no-referrer;
  }
}
```

Add a Content-Security-Policy for the static site once you know your exact asset origins. Note the landing page uses WebGL shaders and inline styles, so `style-src 'unsafe-inline'` is needed for `/`.

---

# 3. Database

- MySQL 8, `utf8mb4`, InnoDB (defaults).
- Back up with `mysqldump --single-transaction prodify` nightly; the data is small and the schema is six tables.
- Run `alembic upgrade head` as part of every deploy, before starting the new API version.
- Migrations are reversible (`alembic downgrade -1`) and tested on SQLite and designed for MySQL.

---

# 4. Observability

- `GET /health` returns `{"status":"ok"}` for load balancer checks.
- Uvicorn access logs go to stdout; forward them to your log system. The API never logs passwords or tokens.
- A startup warning is logged if the default JWT secret is in use (non-production only).

---

# 5. Release checklist

1. `pytest`, `npm run check`, `npm run test:e2e` green.
2. `npm audit` clean; `pip list --outdated` reviewed.
3. New migration tested up and down on a copy of production data.
4. Secrets rotated if any were exposed; `JWT_SECRET_KEY` rotation signs everyone out.
5. Tag the release and update `docs/CHANGELOG.md`.
