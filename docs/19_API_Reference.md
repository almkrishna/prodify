# Prodify

# API Reference

Version 1.1 (2026-10-18). Base path: `/api/v1`. All responses are JSON envelopes:

```json
{ "success": true, "data": { ... } }
{ "success": false, "message": "Human readable", "errors": { "field": "reason" } }
```

Authenticated endpoints require `Authorization: Bearer <access_token>`. A `401` means the token is missing, expired, or was invalidated by a password change.

This document supersedes `04_API_Specification.md` wherever they differ.

---

# Health

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/health` (no prefix) | no | `{"status":"ok"}` |

# Authentication

| Method | Path | Auth | Body / Query | Response |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | no | `name`, `email`, `password`, optional `timezone` (IANA; invalid values fall back to UTC) | 201 `UserResponse` |
| POST | `/auth/login` | no | `email`, `password` | `access_token`, `token_type`, `expires_in`, `user` |
| POST | `/auth/logout` | no | – | 204 (stateless; client discards the token) |
| GET | `/auth/me` | yes | – | `UserResponse` |

`UserResponse`: `id, name, email, theme_preference, timezone, weekly_target_days, github_username, created_at`.

Rate limited: `/auth/login`, `/auth/register` (429 with `Retry-After`).

# Activities

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/activities` | yes | create; 409 if `external_ref` already logged |
| GET | `/activities` | yes | `page`, `limit` (≤100), `type`, `subject`, `date`, `search` |
| GET | `/activities/defaults` | yes | last-used name/subject/topic (and language/platform) per type, for quick-log prefill |
| PUT | `/activities/{id}` | yes | partial update |
| DELETE | `/activities/{id}` | yes | soft delete, 204 |

Activity fields: `activity_type` (`Study`\|`Coding`), `activity_name` (2–255), `subject` (≤100), `topic` (≤255), `notes` (≤5000), `takeaway` (≤500), `activity_date` (not in the future), `start_time`, `end_time` (> start), `difficulty` (1–5), `focus_rating` (1–5), `external_ref` (`source:identifier`, create only). Response adds `duration_minutes`, `source`, `coding_details`, timestamps.

# Coding details

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/activities/{id}/coding` | yes | 409 if exists; 422 if the activity is not Coding |
| PUT | `/activities/{id}/coding` | yes | full replace |
| DELETE | `/activities/{id}/coding` | yes | 204 |

Fields: `language`, `platform`, `project_name`, `problem_name`, `problems_solved` (0–1000), `repository_url`.

# Dashboard

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/dashboard` | yes |

Returns `today` (`study_hours, coding_hours, total_learning_hours, problems_solved, sessions`), `streak` (`current, longest`), `consistency` (`week_start, week_end, target_days, days_active, days_remaining, status, weeks_streak, active_weekdays`), `goal_progress` (`completed, active_goals` or null), `recent_activities` (5), `mini_chart` (always 7 points, zeros filled), `due_reviews`, `has_activity_data`. "Today" is in the user's time zone.

# Goals

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/goals` | yes | `title`, `description`, `goal_type` (`Hours`\|`Problems`\|`Sessions`), `target_value`, `deadline`, `status` |
| GET | `/goals` | yes | `status` filter; returns items plus counts |
| PUT | `/goals/{id}` | yes | partial |
| DELETE | `/goals/{id}` | yes | 204 |

Progress fields on every goal are computed from activities on read.

# Analytics

All take `range` = `7d` \| `30d` \| `90d` \| `year` \| `all`.

| Method | Path | Returns |
| --- | --- | --- |
| GET | `/analytics/study` | daily study hours |
| GET | `/analytics/coding` | daily coding hours and problems |
| GET | `/analytics/comparison` | study vs coding per day |
| GET | `/analytics/subjects` | minutes and percentage per subject |
| GET | `/analytics/languages` | minutes, problems and percentage per language |
| GET | `/analytics/heatmap` | one point per day in range with `level` 0–4 |
| GET | `/analytics/insights` | rule-based insights plus summary |

# Review (Improve)

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/review/weekly` | yes | current vs previous week stats, suggestions, takeaways (see spec 15) |
| GET | `/review/prompts` | yes | due recall checks: `items` (≤8), `total_due` |
| POST | `/review/prompts` | yes | `activity_id`, `stage_days` (3\|7\|30), `recall_rating` (1–3); 201, 409 duplicate, 404 no takeaway |

# Integrations

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/integrations/github/suggestions` | yes | see doc 16; 422 without username, 503 when GitHub unavailable |

# Settings

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/settings/profile` | yes | `SettingsUserResponse` |
| PUT | `/settings/profile` | yes | `name`, `email` (409 if taken) |
| PUT | `/settings/password` | yes | `current_password`, `new_password`; returns a **new** `access_token`; all older tokens become invalid. Rate limited |
| PUT | `/settings/preferences` | yes | `theme_preference`, `timezone` (IANA), `weekly_target_days` (1–7), `github_username` (nullable) |
| GET | `/settings/export` | yes | JSON: user, activities (with takeaway and coding details), goals |
| GET | `/settings/export.csv` | yes | `text/csv` attachment of activities, formula-safe |
| DELETE | `/settings/account` | yes | body `password`, `confirmation: "DELETE"`; 204. Rate limited |

---

# Status codes

| Code | When |
| --- | --- |
| 400 | wrong current password |
| 401 | missing/invalid/stale token, bad login |
| 404 | resource not found or not owned by the caller |
| 409 | duplicate email, duplicate `external_ref`, duplicate review stage, coding details exist |
| 422 | validation failure (`errors` map included) |
| 429 | rate limited (`Retry-After` header) |
| 503 | upstream (GitHub) unavailable |

# Response headers

Every response includes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`, `Content-Security-Policy`, and in production `Strict-Transport-Security`.
