"""Behaviour added in 1.2."""

from datetime import UTC, datetime, timedelta

import pytest
from app.core.config import get_settings
from app.core.security import create_access_token
from app.main import app
from fastapi.testclient import TestClient

from tests.conftest_db import session_scope
from tests.helpers import app_today, days_ago, make_activity

API = "/api/v1"


def _create(client: TestClient, headers: dict[str, str], **kwargs) -> dict:
    response = client.post(f"{API}/activities", headers=headers, json=make_activity(**kwargs))
    assert response.status_code == 201, response.text
    return response.json()["data"]


def _goal(client: TestClient, headers: dict[str, str], **fields) -> dict:
    payload = {"title": "Goal", "goal_type": "Hours", "target_value": 10, **fields}
    response = client.post(f"{API}/goals", headers=headers, json=payload)
    assert response.status_code == 201, response.text
    return response.json()["data"]


# ----- sessions ----------------------------------------------------------


def test_refresh_hands_out_a_working_token(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.post(f"{API}/auth/refresh", headers=auth_headers)
    assert response.status_code == 200, response.text
    renewed = {"Authorization": f"Bearer {response.json()['data']['access_token']}"}
    assert client.get(f"{API}/auth/me", headers=renewed).status_code == 200
    assert client.post(f"{API}/auth/refresh").status_code == 401


def test_refresh_cannot_extend_a_session_past_its_cap(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    from app.modules.auth.models import User

    with session_scope() as db:
        user = db.query(User).one()
        old_sign_in = datetime.now(UTC) - timedelta(days=get_settings().session_max_days, hours=1)
        token = create_access_token(
            subject=str(user.id), password_hash=user.password_hash, signed_in_at=old_sign_in
        )
    expired = {"Authorization": f"Bearer {token}"}
    assert client.post(f"{API}/auth/refresh", headers=expired).status_code == 401


# ----- activities --------------------------------------------------------


def test_deleted_activity_can_be_restored(client: TestClient, auth_headers: dict[str, str]) -> None:
    activity = _create(client, auth_headers, name="Oops", external_ref="github:a/b@2026-01-01")
    url = f"{API}/activities/{activity['id']}"
    assert client.post(f"{url}/restore", headers=auth_headers).status_code == 404  # not deleted

    client.delete(url, headers=auth_headers)
    assert client.post(f"{url}/restore", headers=auth_headers).status_code == 200
    listed = client.get(f"{API}/activities", headers=auth_headers).json()["data"]
    assert [item["activity_name"] for item in listed["items"]] == ["Oops"]

    # Imported again while deleted: restoring would log the same work twice.
    client.delete(url, headers=auth_headers)
    _create(client, auth_headers, name="Again", external_ref="github:a/b@2026-01-01")
    assert client.post(f"{url}/restore", headers=auth_headers).status_code == 409


def test_restore_is_private(client: TestClient, auth_headers: dict[str, str]) -> None:
    activity = _create(client, auth_headers)
    client.delete(f"{API}/activities/{activity['id']}", headers=auth_headers)
    other = client.post(
        f"{API}/auth/register",
        json={"name": "Other", "email": "other@example.com", "password": "Passw0rd!x"},
    )
    assert other.status_code == 201
    login = client.post(
        f"{API}/auth/login", json={"email": "other@example.com", "password": "Passw0rd!x"}
    )
    stranger = {"Authorization": f"Bearer {login.json()['data']['access_token']}"}
    response = client.post(f"{API}/activities/{activity['id']}/restore", headers=stranger)
    assert response.status_code == 404


def test_vocabulary_lists_most_used_first(client: TestClient, auth_headers: dict[str, str]) -> None:
    for subject in ("Docker", "SQL", "SQL", None):
        _create(client, auth_headers, subject=subject)
    data = client.get(f"{API}/activities/vocabulary", headers=auth_headers).json()["data"]
    assert data == {"subjects": ["SQL", "Docker"], "languages": [], "platforms": []}


# ----- goals -------------------------------------------------------------


def test_goal_counts_only_its_subject_and_period(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _create(client, auth_headers, subject="SQL", day=days_ago(40))
    _create(client, auth_headers, subject="sql", day=days_ago(2))
    _create(client, auth_headers, subject="Docker", day=days_ago(1))

    everything = _goal(client, auth_headers, title="All")
    sql = _goal(client, auth_headers, title="SQL", subject="SQL")
    recent = _goal(
        client, auth_headers, title="Recent", subject="SQL", start_date=days_ago(7).isoformat()
    )
    progress = [goal["progress_value"] for goal in (everything, sql, recent)]
    assert progress == [3.0, 2.0, 1.0]


def test_goal_pace_and_overdue(client: TestClient, auth_headers: dict[str, str]) -> None:
    _create(client, auth_headers, start="08:00", end="10:00")
    soon = _goal(client, auth_headers, deadline=(app_today() + timedelta(days=13)).isoformat())
    assert (soon["days_left"], soon["required_per_week"], soon["is_overdue"]) == (13, 4.0, False)

    late = _goal(client, auth_headers, deadline=days_ago(1).isoformat())
    assert (late["days_left"], late["required_per_week"], late["is_overdue"]) == (-1, None, True)

    open_ended = _goal(client, auth_headers, start_date=app_today().isoformat())
    assert (open_ended["days_left"], open_ended["required_per_week"]) == (None, None)
    assert open_ended["current_per_week"] == 2.0


def test_goal_dates_must_be_in_order(client: TestClient, auth_headers: dict[str, str]) -> None:
    goal = _goal(client, auth_headers, deadline=app_today().isoformat())
    response = client.put(
        f"{API}/goals/{goal['id']}",
        headers=auth_headers,
        json={"start_date": (app_today() + timedelta(days=1)).isoformat()},
    )
    assert response.status_code == 422


# ----- analytics ---------------------------------------------------------


def test_trend_fills_quiet_days_and_is_empty_without_data(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    def comparison(range_name: str) -> dict:
        params = {"range": range_name}
        url = f"{API}/analytics/comparison"
        return client.get(url, headers=auth_headers, params=params).json()["data"]

    assert comparison("30d")["items"] == []
    _create(client, auth_headers, day=days_ago(4))
    month = comparison("30d")
    assert (month["granularity"], len(month["items"])) == ("day", 30)
    assert sum(item["study_minutes"] for item in month["items"]) == 60
    assert len(comparison("12m")["items"]) == 12


def test_subjects_merge_different_spellings(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _create(client, auth_headers, subject="SQL", start="09:00", end="11:00")
    _create(client, auth_headers, subject="sql")
    items = client.get(f"{API}/analytics/subjects", headers=auth_headers).json()["data"]["items"]
    assert items == [{"subject": "SQL", "total_minutes": 180, "percentage": 100.0}]


def test_insights_say_nothing_without_data(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    data = client.get(f"{API}/analytics/insights", headers=auth_headers).json()["data"]
    assert data["items"] == []
    assert data["summary"]["change_percentage"] is None

    _create(client, auth_headers)  # nothing before it: no "+100%"
    data = client.get(f"{API}/analytics/insights", headers=auth_headers).json()["data"]
    assert data["summary"]["change_percentage"] is None
    assert not any(item["type"] == "trend" for item in data["items"])


def test_heatmap_levels_have_fixed_meaning(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    for offset, end in enumerate(("09:10", "09:30", "10:00", "11:00"), start=1):
        _create(client, auth_headers, day=days_ago(offset), end=end)
    items = client.get(f"{API}/analytics/heatmap?range=7d", headers=auth_headers).json()["data"]
    assert [point["level"] for point in items["items"][2:6]] == [4, 3, 2, 1]


# ----- recall ------------------------------------------------------------


def test_forgotten_takeaway_comes_back_in_three_days(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    from app.modules.review import service as review_service

    activity = _create(client, auth_headers, day=days_ago(3), takeaway="Joins before filters")
    answer = {"activity_id": activity["id"], "stage_days": 3, "recall_rating": 1}
    recorded = client.post(f"{API}/review/prompts", headers=auth_headers, json=answer)
    assert recorded.status_code == 201
    prompts = client.get(f"{API}/review/prompts", headers=auth_headers).json()["data"]
    back_on = app_today() + timedelta(days=3)
    assert (prompts["items"], prompts["next_due_date"]) == ([], back_on.isoformat())

    monkeypatch.setattr(review_service, "today_in_timezone", lambda _zone: back_on)
    prompts = client.get(f"{API}/review/prompts", headers=auth_headers).json()["data"]
    assert [item["stage_days"] for item in prompts["items"]] == [3]
    # The same stage can be answered a second time.
    again = client.post(
        f"{API}/review/prompts", headers=auth_headers, json={**answer, "recall_rating": 3}
    )
    assert again.status_code == 201


def test_check_that_is_not_due_cannot_be_answered(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    activity = _create(client, auth_headers, takeaway="Fresh today")
    answer = {"activity_id": activity["id"], "stage_days": 3, "recall_rating": 3}
    response = client.post(f"{API}/review/prompts", headers=auth_headers, json=answer)
    assert response.status_code == 409


# ----- operations --------------------------------------------------------


def test_health_identifies_the_service(client: TestClient) -> None:
    body = client.get("/health").json()
    assert (body["status"], body["service"]) == ("ok", "prodify")
    assert body["version"] == app.version


def test_unexpected_errors_are_json_with_a_reference(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.modules.auth.service import AuthService

    def boom(*args, **kwargs):  # noqa: ANN002, ANN003, ANN202
        raise RuntimeError("secret detail")

    monkeypatch.setattr(AuthService, "authenticate", boom, raising=False)
    monkeypatch.setattr(AuthService, "login", boom, raising=False)
    origin = get_settings().cors_origins[0]
    with TestClient(app, raise_server_exceptions=False) as quiet_client:
        response = quiet_client.post(
            f"{API}/auth/login",
            json={"email": "a@example.com", "password": "Passw0rd!"},
            headers={"Origin": origin},
        )
    assert response.status_code == 500
    assert response.json()["success"] is False
    assert "secret detail" not in response.text
    assert response.headers["access-control-allow-origin"] == origin


def test_export_includes_recall_reviews(client: TestClient, auth_headers: dict[str, str]) -> None:
    activity = _create(client, auth_headers, day=days_ago(3), takeaway="Joins before filters")
    client.post(
        f"{API}/review/prompts",
        headers=auth_headers,
        json={"activity_id": activity["id"], "stage_days": 3, "recall_rating": 2},
    )
    exported = client.get(f"{API}/settings/export", headers=auth_headers).json()["data"]
    assert [r["recall_rating"] for r in exported["activities"][0]["reviews"]] == [2]
