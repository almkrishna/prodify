# Prodify

# GitHub Integration

Version 1.1 (2026-10-18)

---

# Purpose

Developers love automatic tracking and dislike typing. The GitHub integration reduces logging a coding session to confirming one.

It is deliberately conservative: it reads public data only, needs no token, and never invents a duration.

---

# How it works

1. The user saves their GitHub username in **Settings → Integrations**. It is validated against GitHub's username rule and stored in `users.github_username`.
2. On the Activities page, the **From GitHub** panel calls `GET /integrations/github/suggestions`.
3. The backend fetches `https://api.github.com/users/{username}/events/public` (up to 100 events, 10-second timeout, redirects disabled), keeps `PushEvent`s from the last 14 days, converts their timestamps to the user's time zone, and groups commits by `(repository, local date)`.
4. Each group becomes a suggestion with `external_ref = "github:{owner/repo}@{YYYY-MM-DD}"`, commit count, first and last push times, and up to five first-line commit messages.
5. Suggestions whose `external_ref` already exists in the user's activities are filtered out.
6. **Log this** opens the full activity form prefilled: type Coding, name = repository, date, start = first push time, end = last push time (or +30 min if a single push), notes = commit messages, and coding details with project name and repository URL. The user adjusts the times and saves.
7. The saved activity carries `source = "github"` and the `external_ref`, so it is never suggested again. The timeline shows a "Coding · github" pill.

---

# API

`GET /integrations/github/suggestions` (auth required)

Response `data`:

```json
{
  "username": "octocat",
  "checked_days": 14,
  "items": [
    {
      "external_ref": "github:octocat/hello@2026-10-17",
      "repository": "octocat/hello",
      "repository_url": "https://github.com/octocat/hello",
      "activity_date": "2026-10-17",
      "push_count": 2,
      "commit_count": 3,
      "messages": ["Add README", "Fix typo", "Refactor"],
      "first_commit_time": "10:00",
      "last_commit_time": "12:00"
    }
  ]
}
```

Errors:

| Status | Meaning |
| --- | --- |
| 422 | No or invalid username saved, or GitHub user not found |
| 503 | GitHub unreachable, rate limited (unauthenticated limit is 60 requests/hour per IP), or unexpected response |

---

# Security notes

- The only outbound host is `GITHUB_API_BASE_URL` (settings). Usernames are validated before being placed in the path, so the endpoint cannot be used as a proxy.
- Nothing is written to GitHub. No OAuth, no personal access token.
- Commit messages are truncated to 120 characters and rendered as text.

---

# Limitations and future options

- Only public events are visible. Private repositories need a user-supplied token with `read:user` scope; store it encrypted if this is added.
- The public events API returns at most ~300 recent events; very active users may see fewer days.
- WakaTime import could follow the same "suggest, user confirms" pattern with real tracked durations.
