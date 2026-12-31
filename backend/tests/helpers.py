from datetime import date, timedelta

from app.shared.dates import today_in_timezone


def app_today() -> date:
    """Today as the app computes it for a default (UTC) user."""
    return today_in_timezone("UTC")


def make_activity(
    *,
    activity_type: str = "Study",
    name: str = "SQL practice",
    day: date | None = None,
    start: str = "09:00",
    end: str = "10:00",
    subject: str | None = "SQL",
    takeaway: str | None = None,
    focus: int | None = None,
    external_ref: str | None = None,
) -> dict:
    payload: dict = {
        "activity_type": activity_type,
        "activity_name": name,
        "subject": subject,
        "topic": None,
        "notes": None,
        "activity_date": (day or app_today()).isoformat(),
        "start_time": start,
        "end_time": end,
        "difficulty": None,
        "focus_rating": focus,
        "takeaway": takeaway,
    }
    if external_ref:
        payload["external_ref"] = external_ref
    return payload


def days_ago(count: int) -> date:
    return app_today() - timedelta(days=count)
