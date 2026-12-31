# Prodify

# Consistency, Weekly Review and Recall Specification

Version 1.1 (2026-10-18)

---

# Purpose

This document specifies the three features added to turn Prodify from a logger into something that changes behaviour:

1. **Weekly consistency target** (replaces the all-or-nothing streak as the primary signal)
2. **Weekly review** (the "Improve" step with prescriptive suggestions)
3. **Takeaways and recall checks** (spaced retrieval at 3, 7 and 30 days)

They follow the product rules: store facts, compute everything else, never show fake numbers.

---

# 1. Weekly consistency target

## Why

Research on habit and fitness trackers shows that users quit when gaps are displayed as failures and when they cannot see how to act on the data. Self-taught developers in particular live in boom-and-bust cycles. A daily streak punishes one bad day; a weekly target absorbs it.

## Model

Each user has `weekly_target_days` (1–7, default 5), editable in Settings.

The week is Monday to Sunday in the **user's time zone** (`users.timezone`). "Today" is computed with `today_in_timezone()`; never with the server clock alone.

For the current week, with `needed = target - days_active` and `days_remaining` = future days in the week plus today if nothing is logged yet:

| Status | Rule | Message tone |
| --- | --- | --- |
| `achieved` | `needed <= 0` | Celebrate; extra days are a bonus, not a debt |
| `on_track` | `needed < days_remaining` | Factual: "2 more days with 4 left" |
| `at_risk` | `needed == days_remaining` | Honest urgency: every remaining day counts |
| `missed` | `needed > days_remaining` | No shaming: "next week starts clean", offer to lower the target |

`weeks_streak` counts consecutive weeks (ending with the current one if achieved) that met the target.

The daily streak is still computed and shown as a secondary metric.

Implementation: `backend/app/shared/consistency.py`, surfaced in `GET /dashboard` under `consistency`.

## UI

`ConsistencyCard` on the dashboard: ring showing `days_active / target`, seven weekday cells (active, today, future), status copy, weeks-on-target and days-left.

---

# 2. Weekly review ("Improve")

## Why

The analytics page describes the past. The review tells the user what to do next. Insight without a next action is what makes trackers feel useless.

## Data

`GET /review/weekly` returns:

- `current` and `previous` `PeriodStats`: total/study/coding hours, sessions, active days, problems solved, average focus, top subject, takeaways written.
- `consistency_status`, `target_days`, `weeks_streak`.
- `best_start_hour`: the most common session start hour in the last 30 days (needs at least 3 sessions).
- `suggestions`: up to six, each with `kind`, `title`, `description`, optional `action_label` and `action_path`.
- `takeaways`: this week's takeaways in chronological order.

## Suggestion rules (in order)

| kind | Condition | Suggestion |
| --- | --- | --- |
| `consistency` | always | Status-specific message and action |
| `trend` | hours < 70% of last week | "Hours are down N%", framed as information |
| `trend` | hours > 130% of last week | "Strong week", advise protecting the routine |
| `practice` | a subject studied ≥ 3 times in 30 days with no coding session on that subject or language | "Practise X" with a link to log a coding session |
| `rhythm` | any session ≥ 120 min, days active < target, ≤ 3 sessions | "Fewer marathons, more days" |
| `focus` | average focus < 3 | shorter sessions at the best hour |
| `timing` | `best_start_hour` known | "You usually start around HH:00" |
| `retention` | sessions this week but zero takeaways | ask for one-line takeaways |
| `detail` | ≥ 2 coding sessions without details and zero problems | ask for coding details |
| `start` | no sessions in either week | "Log your first session" |

Rules live in `ReviewService._build_suggestions`. Every rule must be backed by a test in `backend/tests/test_review.py`. Suggestions must be derived from the user's data; generic advice is not allowed.

---

# 3. Takeaways and recall checks

## Why

Students report that retention is the real problem and that nothing closes the loop from "I studied X" to "do I still remember X". A one-line takeaway costs five seconds to write and gives Prodify something concrete to resurface.

## Data

- `activities.takeaway` — up to 500 characters, optional, offered in the quick log and full form.
- `activity_reviews` — one row per answer: `stage_days` ∈ {3, 7, 30}, `recall_rating` ∈ {1 forgot, 2 partly, 3 remembered}, `reviewed_at`.

## Scheduling

`GET /review/prompts` lists due checks:

- The ladder is 3, 7 and 30 days after the session; one check per activity at a time.
- **Remembered** moves to the next stage. After a late answer the full gap between two stages still applies, so a question never comes straight back.
- **Partly** repeats the same stage, at most a week later.
- **Forgot** starts the ladder again from the day of the answer.
- A check nobody answered for 14 days is dropped in favour of the next stage, so old sessions do not pile up.
- Results are sorted by due date; the response includes `total_due` and at most 8 items.

`POST /review/prompts` records an answer; answering a check that is not due returns `409`. Activities without a takeaway cannot be reviewed (`404`).

## UI

- Dashboard: banner with the number of due checks and the first three prompts.
- Improve page: all due prompts.
- Each prompt shows the question first ("What did you take away from …?") and reveals the stored takeaway only after a click, then offers Forgot / Partly / Remembered.
- The navigation badge on **Improve** shows the due count.

## Non-goals (for now)

- Adaptive intervals based on `recall_rating` (data is stored, scheduling can use it later).
- Flashcard-style editing of takeaways.
