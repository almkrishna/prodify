from dataclasses import dataclass
from datetime import date, timedelta
from typing import Literal

from app.shared.dates import week_bounds

ConsistencyStatus = Literal["achieved", "on_track", "at_risk", "missed"]


@dataclass(frozen=True)
class WeeklyConsistency:
    week_start: date
    week_end: date
    target_days: int
    days_active: int
    days_remaining: int
    status: ConsistencyStatus
    weeks_streak: int
    active_weekdays: list[int]  # 0 = Monday ... 6 = Sunday


def calculate_weekly_consistency(
    *, activity_dates: list[date], today: date, target_days: int
) -> WeeklyConsistency:
    """Weekly target model instead of an all-or-nothing daily streak.

    - achieved: target met this week.
    - on_track: target reachable with at least one spare day (today counts if unlogged).
    - at_risk: target reachable only if every remaining day is logged.
    - missed: target cannot be met this week; next week starts fresh.
    """
    target_days = min(max(target_days, 1), 7)
    unique_dates = set(activity_dates)
    week_start, week_end = week_bounds(today)
    active_this_week = sorted(d for d in unique_dates if week_start <= d <= week_end)
    days_active = len(active_this_week)

    days_remaining = (week_end - today).days
    if today not in unique_dates:
        days_remaining += 1

    needed = target_days - days_active
    if needed <= 0:
        status: ConsistencyStatus = "achieved"
    elif needed < days_remaining:
        status = "on_track"
    elif needed == days_remaining:
        status = "at_risk"
    else:
        status = "missed"

    weeks_streak = 1 if status == "achieved" else 0
    cursor_start = week_start - timedelta(days=7)
    while True:
        cursor_end = cursor_start + timedelta(days=6)
        active = sum(1 for d in unique_dates if cursor_start <= d <= cursor_end)
        if active >= target_days:
            weeks_streak += 1
            cursor_start -= timedelta(days=7)
        else:
            break
        if cursor_start < min(unique_dates, default=cursor_start):
            break

    return WeeklyConsistency(
        week_start=week_start,
        week_end=week_end,
        target_days=target_days,
        days_active=days_active,
        days_remaining=max(days_remaining, 0),
        status=status,
        weeks_streak=weeks_streak,
        active_weekdays=[d.weekday() for d in active_this_week],
    )
