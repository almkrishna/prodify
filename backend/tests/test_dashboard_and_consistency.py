from datetime import date, timedelta

from app.shared.consistency import calculate_weekly_consistency
from fastapi.testclient import TestClient

from tests.helpers import days_ago, make_activity


def _monday(day: date) -> date:
    return day - timedelta(days=day.weekday())


def test_consistency_achieved_and_weeks_streak() -> None:
    today = date(2026, 10, 15)  # Thursday
    monday = _monday(today)
    dates = [monday + timedelta(days=i) for i in range(4)]  # Mon..Thu this week
    dates += [monday - timedelta(days=7) + timedelta(days=i) for i in range(5)]  # last week
    dates += [monday - timedelta(days=14) + timedelta(days=i) for i in range(3)]  # two weeks ago

    result = calculate_weekly_consistency(activity_dates=dates, today=today, target_days=4)
    assert result.status == "achieved"
    assert result.days_active == 4
    assert result.weeks_streak == 2  # this week + last week; two weeks ago missed
    assert result.active_weekdays == [0, 1, 2, 3]


def test_consistency_on_track_at_risk_and_missed() -> None:
    today = date(2026, 10, 15)  # Thursday: Fri, Sat, Sun remain (+ today unlogged)
    monday = _monday(today)

    on_track = calculate_weekly_consistency(activity_dates=[monday], today=today, target_days=4)
    assert on_track.status == "on_track"
    assert on_track.days_remaining == 4

    at_risk = calculate_weekly_consistency(activity_dates=[monday], today=today, target_days=5)
    assert at_risk.status == "at_risk"

    missed = calculate_weekly_consistency(activity_dates=[], today=today, target_days=7)
    assert missed.status == "missed"
    assert missed.weeks_streak == 0


def test_consistency_today_logged_counts_remaining_correctly() -> None:
    today = date(2026, 10, 18)  # Sunday
    result = calculate_weekly_consistency(activity_dates=[today], today=today, target_days=2)
    assert result.days_remaining == 0
    assert result.status == "missed"


def test_dashboard_reports_today_consistency_and_chart(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    client.post("/api/v1/activities", headers=auth_headers, json=make_activity())
    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(activity_type="Coding", name="Algorithms", start="11:00", end="11:30"),
    )
    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(day=days_ago(1), name="Yesterday"),
    )

    response = client.get("/api/v1/dashboard", headers=auth_headers)
    assert response.status_code == 200, response.text
    data = response.json()["data"]

    assert data["today"]["study_hours"] == 1.0
    assert data["today"]["coding_hours"] == 0.5
    assert data["today"]["sessions"] == 2
    assert data["streak"]["current"] == 2
    assert data["consistency"]["target_days"] == 5
    assert data["consistency"]["days_active"] >= 1
    assert data["consistency"]["status"] in {"achieved", "on_track", "at_risk", "missed"}
    assert len(data["mini_chart"]) == 7
    assert data["mini_chart"][-1]["study_hours"] == 1.0
    assert data["has_activity_data"] is True
    assert data["due_reviews"] == 0


def test_dashboard_empty_state(client: TestClient, auth_headers: dict[str, str]) -> None:
    data = client.get("/api/v1/dashboard", headers=auth_headers).json()["data"]
    assert data["has_activity_data"] is False
    assert data["streak"] == {"current": 0, "longest": 0}
    assert data["goal_progress"] is None
    assert len(data["mini_chart"]) == 7
