# Prodify

# Security

Version 1.1 (2026-10-18)

---

# Purpose

This document records what Prodify does to protect user accounts and data, what it deliberately does not do yet, and the rules for keeping it that way.

---

# Threat model

Prodify is a single-tenant-per-user web application. Each user's sessions, goals and reviews are private to them. The main risks are:

1. Credential attacks (guessing, stuffing).
2. Token theft or replay.
3. Cross-user data access through ID manipulation.
4. Injection: SQL, HTML/JS in stored text, CSV formulas.
5. Abuse of the GitHub integration as a request proxy (SSRF).
6. Misconfiguration in production (default secrets, open docs).

---

# Controls in place

## Authentication

- Passwords are hashed with **bcrypt** (cost 12). Plain passwords are never stored or logged.
- Password policy: 8–72 characters, no leading/trailing whitespace, must mix letters with numbers or symbols. Enforced on register and on change.
- Login failures return one generic message regardless of whether the email exists.
- **Rate limiting** on `/auth/login`, `/auth/register`, `/settings/password` and `/settings/account`: 10 attempts per IP per 60 seconds by default (`AUTH_RATE_LIMIT_*`). Returns `429` with `Retry-After`. The limiter is in-process; use a shared store if you run multiple instances.

## Tokens

- Access tokens are HS256 JWTs with `exp`, `iat`, `type=access` and a `ver` claim: a 16-hex-character SHA-256 fingerprint of the password hash.
- `get_current_user` rejects any token whose `ver` does not match the current password hash. **Changing the password invalidates every existing token** without server-side state. The password-change endpoint returns a fresh token for the current device.
- The frontend stores the token in `localStorage`. On any `401` from a protected call it clears the token and resets client state. A move to `httpOnly` cookies is listed under future work.

## Authorisation

- Every repository query is scoped by `user_id`. Cross-user reads, updates and deletes return `404`, never the other user's data (covered by tests).

## Input validation

- All request bodies are Pydantic models with length limits, enum restrictions and normalisation.
- `external_ref` must match `^[a-z]+:[A-Za-z0-9._/@:-]{1,200}$`.
- GitHub usernames must match GitHub's own rule (`^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$`).
- Time zones are validated against the IANA database.
- Query parameters `search` and `subject` are capped at 100 characters.
- SQL is always parameterised through SQLAlchemy; no string-built queries exist.

## Output hardening

- API responses carry: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cache-Control: no-store`, and a restrictive `Content-Security-Policy` (`default-src 'none'`). HSTS is added when `APP_ENV=production`.
- CSV export prefixes any cell starting with `=`, `+`, `-`, `@`, tab or carriage return with a quote, neutralising spreadsheet formula injection.
- React escapes all rendered text. Chart tooltips are built from numbers and dates, not raw user strings.
- Error responses are uniform JSON (`{"success": false, "message": ...}`); stack traces are never returned.

## GitHub integration

- Only the fixed host in `GITHUB_API_BASE_URL` is contacted, only the `/users/{username}/events/public` path, with redirects disabled and a 10-second timeout.
- No GitHub token is stored or requested. Only public data is read.
- Durations are never fabricated from commits; the user confirms start and end time.

## Configuration

- The app **refuses to start** with `APP_ENV=production` if `JWT_SECRET_KEY` is the default or shorter than 32 characters.
- OpenAPI docs are disabled unless `DEBUG=true`.
- `ALLOWED_HOSTS` enables Starlette's trusted-host check.
- CORS allows only the listed origins, the methods the API uses, and the `Authorization`/`Content-Type` headers.

## Dependencies

- `npm audit` reports 0 vulnerabilities as of this version. ECharts was upgraded to 6.1 to clear a published XSS advisory, and `echarts-for-react` was replaced by a 40-line in-house wrapper.
- Python dependencies are pinned in `requirements.txt`.

---

# Known gaps and future work

| Gap | Risk | Plan |
| --- | --- | --- |
| Token in `localStorage` | XSS could exfiltrate it | Move to `httpOnly` cookie with CSRF token |
| Renewed access tokens instead of rotating refresh tokens | A stolen token can be renewed until 30 days after sign-in or a password change | Rotating refresh tokens in an `httpOnly` cookie |
| No email verification / password reset | Account recovery requires support | Add signed, time-limited email links |
| In-process rate limiter | Not shared across instances | Redis-backed limiter behind the same interface |
| No audit log | Hard to investigate abuse | Log auth events with IP and user agent |
| No 2FA | Credential theft = account access | TOTP as an optional setting |

---

# Rules for contributors

1. Never return another user's row, even as a `403`; always `404`.
2. Never build SQL from strings.
3. Every new text field gets a maximum length in its Pydantic model.
4. Any new outbound HTTP call must use a fixed base URL from settings, a timeout, and `follow_redirects=False`.
5. Anything that changes credentials must be rate limited.
6. Do not add `dangerouslySetInnerHTML` without a sanitiser and a review.
7. Run `npm audit` and `pip list --outdated` before each release.
