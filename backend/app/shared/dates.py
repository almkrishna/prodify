from datetime import UTC, date, datetime, timedelta, tzinfo
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def _load_zone(timezone_name: str) -> ZoneInfo | None:
    try:
        return ZoneInfo(timezone_name)
    except (ZoneInfoNotFoundError, ValueError, OSError):
        # OSError: on Linux a region name such as "America" is a directory.
        return None


def is_valid_timezone(timezone_name: str) -> bool:
    return timezone_name.upper() == "UTC" or _load_zone(timezone_name) is not None


def resolve_timezone(timezone_name: str | None) -> tzinfo:
    """Resolve an IANA zone name, falling back to UTC for unknown or missing zones."""
    if not timezone_name or timezone_name.upper() == "UTC":
        return UTC
    return _load_zone(timezone_name) or UTC


def today_in_timezone(timezone_name: str | None) -> date:
    """Return the user's local calendar date."""
    return datetime.now(resolve_timezone(timezone_name)).date()


def local_date(moment: datetime, timezone_name: str | None) -> date:
    """Calendar date of a stored timestamp for the user. Naive values are UTC (SQLite)."""
    aware = moment if moment.tzinfo else moment.replace(tzinfo=UTC)
    return aware.astimezone(resolve_timezone(timezone_name)).date()


def is_future_date(value: date) -> bool:
    """True when `value` has not started anywhere on Earth yet (zones run up to UTC+14)."""
    return value > (datetime.now(UTC) + timedelta(hours=14)).date()


def week_bounds(day: date) -> tuple[date, date]:
    """Monday-to-Sunday bounds of the ISO week containing `day`."""
    start = day - timedelta(days=day.weekday())
    return start, start + timedelta(days=6)
