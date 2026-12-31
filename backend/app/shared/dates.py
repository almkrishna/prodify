from datetime import UTC, date, datetime, timedelta, tzinfo
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def resolve_timezone(timezone_name: str | None) -> tzinfo:
    """Resolve an IANA zone name, falling back to UTC for unknown or missing zones."""
    if not timezone_name or timezone_name.upper() == "UTC":
        return UTC
    try:
        return ZoneInfo(timezone_name)
    except (ZoneInfoNotFoundError, ValueError):
        return UTC


def today_in_timezone(timezone_name: str | None) -> date:
    """Return the user's local calendar date."""
    return datetime.now(resolve_timezone(timezone_name)).date()


def week_bounds(day: date) -> tuple[date, date]:
    """Monday-to-Sunday bounds of the ISO week containing `day`."""
    start = day - timedelta(days=day.weekday())
    return start, start + timedelta(days=6)
