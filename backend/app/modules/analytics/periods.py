"""Date windows and chart buckets for the analytics ranges."""

from calendar import monthrange
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Literal

from app.shared.dates import week_bounds

AnalyticsRange = Literal["7d", "30d", "90d", "12m", "year", "all"]
Granularity = Literal["day", "week", "month"]

MAX_DAILY_BUCKETS = 31
MAX_WEEKLY_BUCKET_DAYS = 120


@dataclass(frozen=True)
class Period:
    start: date
    end: date

    @property
    def granularity(self) -> Granularity:
        """Coarse enough that a chart never draws hundreds of hairline bars."""
        days = (self.end - self.start).days + 1
        if days <= MAX_DAILY_BUCKETS:
            return "day"
        return "week" if days <= MAX_WEEKLY_BUCKET_DAYS else "month"

    def bucket_of(self, day: date) -> date:
        if self.granularity == "week":
            return week_bounds(day)[0]
        return day.replace(day=1) if self.granularity == "month" else day

    def buckets(self) -> list[date]:
        """Every bucket in the period, so quiet days show as gaps instead of vanishing."""
        starts: list[date] = []
        cursor = self.bucket_of(self.start)
        while cursor <= self.end:
            starts.append(cursor)
            if self.granularity == "month":
                cursor += timedelta(days=monthrange(cursor.year, cursor.month)[1])
            else:
                cursor += timedelta(days=7 if self.granularity == "week" else 1)
        return starts


def _year_earlier(day: date) -> date:
    return day.replace(year=day.year - 1, day=28 if (day.month, day.day) == (2, 29) else day.day)


def resolve_period(range_name: AnalyticsRange, *, today: date, first_day: date | None) -> Period:
    """The window a range covers. `first_day` is the user's first logged day."""
    if range_name == "7d":
        start = today - timedelta(days=6)
    elif range_name == "30d":
        start = today - timedelta(days=29)
    elif range_name == "90d":  # 13 calendar weeks, so weekly bars are whole weeks
        start = week_bounds(today)[0] - timedelta(weeks=12)
    elif range_name == "12m":  # 12 calendar months including this one
        month_index = today.year * 12 + today.month - 12
        start = date(month_index // 12, month_index % 12 + 1, 1)
    elif range_name == "year":
        start = date(today.year, 1, 1)
    else:
        start = min(first_day or today, today)
    return Period(start, today)


def previous_period(range_name: AnalyticsRange, period: Period) -> Period | None:
    """The equally long stretch to compare with; "all" has nothing before it."""
    if range_name == "all":
        return None
    if range_name in ("12m", "year"):
        return Period(_year_earlier(period.start), _year_earlier(period.end))
    shift = timedelta(days={"7d": 7, "30d": 30, "90d": 91}[range_name])
    return Period(period.start - shift, period.end - shift)
