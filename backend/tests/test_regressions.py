"""One test per defect fixed in 1.2. Each of these failed on 1.1."""

from datetime import date, timedelta

import httpx
import pytest
from app.modules.integrations import service as github_service
from fastapi.testclient import TestClient

from tests.helpers import app_today, days_ago, make_activity

API = "/api/v1"


def _create(client: TestClient, headers: dict[str, str], **kwargs) -> dict:
    response = client.post(f"{API}/activities", headers=headers, json=make_activity(**kwargs))
    assert response.status_code == 201, response.text
    return response.json()["data"]


# ----- crashes (HTTP 500) ------------------------------------------------


def test_long_multibyte_password_is_a_validation_error_not_a_crash(client: TestClient) -> None:
    # 41 characters but 81 bytes: bcrypt only accepts 72 bytes.
    response = client.post(
        f"{API}/auth/register",
        json={"name": "Zoë", "email": "zoe@example.com", "password": "é" * 40 + "1"},
    )
    assert response.status_code == 422
    assert "password" in response.json()["errors"]


@pytest.mark.parametrize(
    "field", ["activity_name", "activity_type", "activity_date", "start_time", "end_time"]
)
def test_required_activity_fields_cannot_be_nulled(
    client: TestClient, auth_headers: dict[str, str], field: str
) -> None:
    activity = _create(client, auth_headers)
    response = client.put(
        f"{API}/activities/{activity['id']}", headers=auth_headers, json={field: None}
    )
    assert response.status_code == 422


@pytest.mark.parametrize("field", ["title", "goal_type", "target_value", "status"])
def test_required_goal_fields_cannot_be_nulled(
    client: TestClient, auth_headers: dict[str, str], field: str
) -> None:
    goal = client.post(
        f"{API}/goals",
        headers=auth_headers,
        json={"title": "Ship it", "goal_type": "Hours", "target_value": 5},
    ).json()["data"]
    response = client.put(f"{API}/goals/{goal['id']}", headers=auth_headers, json={field: None})
    assert response.status_code == 422


def test_time_with_utc_offset_is_rejected_cleanly(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.post(
        f"{API}/activities", headers=auth_headers, json=make_activity(start="09:00Z", end="10:00")
    )
    assert response.status_code == 422


def test_github_push_with_an_empty_commit_message(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    client.put(
        f"{API}/settings/preferences",
        headers=auth_headers,
        json={"timezone": "UTC", "weekly_target_days": 5, "github_username": "octocat"},
    )
    event = {
        "type": "PushEvent",
        "repo": {"name": "octocat/hello"},
        "created_at": f"{days_ago(1).isoformat()}T10:00:00Z",
        "payload": {"commits": [{"message": ""}, {"message": "Real one"}]},
    }
    # GitHub no longer sends commits with push events; that push must still count.
    bare = {**event, "repo": {"name": "octocat/bare"}, "payload": {"ref": "refs/heads/main"}}

    def fake_get(url: str, **kwargs):  # noqa: ANN003
        return httpx.Response(200, json=[event, bare], request=httpx.Request("GET", url))

    monkeypatch.setattr(github_service.httpx, "get", fake_get)
    response = client.get(f"{API}/integrations/github/suggestions", headers=auth_headers)
    assert response.status_code == 200, response.text
    items = {item["repository"]: item for item in response.json()["data"]["items"]}
    assert items["octocat/hello"]["messages"] == ["Real one"]
    assert items["octocat/bare"]["commit_count"] == 0
    assert items["octocat/bare"]["push_count"] == 1


def test_github_non_json_answer_is_reported_as_unavailable(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    client.put(
        f"{API}/settings/preferences",
        headers=auth_headers,
        json={"timezone": "UTC", "weekly_target_days": 5, "github_username": "octocat"},
    )

    def html(url: str, **kwargs):  # noqa: ANN003
        return httpx.Response(200, text="<html>", request=httpx.Request("GET", url))

    monkeypatch.setattr(github_service.httpx, "get", html)
    response = client.get(f"{API}/integrations/github/suggestions", headers=auth_headers)
    assert response.status_code == 503


# ----- wrong data --------------------------------------------------------


def test_notes_keep_their_line_breaks(client: TestClient, auth_headers: dict[str, str]) -> None:
    payload = {**make_activity(), "notes": "Commits:\r\n- Add README  \n- Fix typo\n\n"}
    created = client.post(f"{API}/activities", headers=auth_headers, json=payload)
    assert created.json()["data"]["notes"] == "Commits:\n- Add README\n- Fix typo"


def test_update_rejects_a_future_date(client: TestClient, auth_headers: dict[str, str]) -> None:
    activity = _create(client, auth_headers)
    response = client.put(
        f"{API}/activities/{activity['id']}",
        headers=auth_headers,
        json={"activity_date": days_ago(-5).isoformat()},
    )
    assert response.status_code == 422


def test_sub_minute_session_is_rejected(client: TestClient, auth_headers: dict[str, str]) -> None:
    response = client.post(
        f"{API}/activities",
        headers=auth_headers,
        json=make_activity(start="09:00:00", end="09:00:30"),
    )
    assert response.status_code == 422


def test_switching_coding_to_study_drops_coding_details(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    activity = _create(client, auth_headers, activity_type="Coding", name="Drills")
    client.post(
        f"{API}/activities/{activity['id']}/coding",
        headers=auth_headers,
        json={"language": "Python", "problems_solved": 4},
    )
    updated = client.put(
        f"{API}/activities/{activity['id']}", headers=auth_headers, json={"activity_type": "Study"}
    )
    assert updated.json()["data"]["coding_details"] is None
    today = client.get(f"{API}/dashboard", headers=auth_headers).json()["data"]["today"]
    assert today["problems_solved"] == 0


def test_repository_url_must_be_http(client: TestClient, auth_headers: dict[str, str]) -> None:
    activity = _create(client, auth_headers, activity_type="Coding", name="Drills")
    response = client.post(
        f"{API}/activities/{activity['id']}/coding",
        headers=auth_headers,
        json={"repository_url": "javascript:alert(1)"},
    )
    assert response.status_code == 422


def test_search_treats_wildcards_literally_and_covers_takeaways(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    _create(client, auth_headers, name="Reached 100% coverage")
    _create(client, auth_headers, name="Plain session", takeaway="Bridge networks isolate")

    def total(term: str) -> int:
        params = {"search": term}
        response = client.get(f"{API}/activities", headers=auth_headers, params=params)
        return response.json()["data"]["total"]

    assert total("100%") == 1
    assert total("%") == 1
    assert total("bridge") == 1


def test_subject_filter_ignores_case(client: TestClient, auth_headers: dict[str, str]) -> None:
    _create(client, auth_headers, subject="SQL")
    response = client.get(f"{API}/activities", headers=auth_headers, params={"subject": "sql"})
    assert response.json()["data"]["total"] == 1


def test_streak_survives_until_the_day_is_over(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    for offset in (1, 2, 3):
        _create(client, auth_headers, day=days_ago(offset))
    streak = client.get(f"{API}/dashboard", headers=auth_headers).json()["data"]["streak"]
    assert streak == {"current": 3, "longest": 3}


def test_best_weekday_is_the_weekday_with_most_time_not_the_longest_day(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    # One 100-minute day against two 60-minute days on another weekday.
    _create(client, auth_headers, day=days_ago(1), start="09:00", end="10:40")
    _create(client, auth_headers, day=days_ago(2))
    _create(client, auth_headers, day=days_ago(9))
    summary = client.get(
        f"{API}/analytics/insights", headers=auth_headers, params={"range": "30d"}
    ).json()["data"]["summary"]
    assert summary["most_productive_day"] == days_ago(2).strftime("%A")


def test_sessions_without_a_language_do_not_become_the_top_language(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    unnamed = _create(client, auth_headers, activity_type="Coding", name="Untagged", end="13:00")
    named = _create(
        client, auth_headers, activity_type="Coding", name="Tagged", start="14:00", end="15:00"
    )
    for activity, details in ((unnamed, {}), (named, {"language": "Go"})):
        client.post(f"{API}/activities/{activity['id']}/coding", headers=auth_headers, json=details)

    languages = client.get(f"{API}/analytics/languages", headers=auth_headers).json()["data"]
    assert [(i["language"], i["percentage"]) for i in languages["items"]] == [("Go", 100.0)]
    insights = client.get(f"{API}/analytics/insights", headers=auth_headers).json()["data"]
    assert not any("None" in item["description"] for item in insights["items"])


def test_analytics_uses_the_users_day_not_the_servers(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    # The user's zone is already on a day the 7-day window must end on.
    from app.shared import dates

    local_today = app_today() + timedelta(days=1)
    client.put(
        f"{API}/settings/preferences",
        headers=auth_headers,
        json={"timezone": "Pacific/Kiritimati", "weekly_target_days": 5},
    )

    class FrozenDatetime(dates.datetime):
        @classmethod
        def now(cls, tz=None):  # noqa: ANN001, ANN206
            return cls(local_today.year, local_today.month, local_today.day, 9, tzinfo=tz)

    monkeypatch.setattr(dates, "datetime", FrozenDatetime)
    _create(client, auth_headers, day=local_today)
    items = client.get(f"{API}/analytics/study", headers=auth_headers).json()["data"]["items"]
    assert items[-1]["activity_date"] == local_today.isoformat()
    assert items[-1]["study_hours"] == 1.0


def test_unknown_analytics_range_is_rejected(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.get(f"{API}/analytics/study?range=forever", headers=auth_headers)
    assert response.status_code == 422


def test_goal_filter_uses_the_status_shown_and_counts_every_goal(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    for title, target in (("Tiny", 1), ("Huge", 500)):
        client.post(
            f"{API}/goals",
            headers=auth_headers,
            json={"title": title, "goal_type": "Hours", "target_value": target},
        )
    _create(client, auth_headers, start="08:00", end="10:00")  # completes "Tiny"

    def listed(status: str) -> dict:
        params = {"status": status}
        return client.get(f"{API}/goals", headers=auth_headers, params=params).json()["data"]

    completed, active = listed("Completed"), listed("Active")
    assert [goal["title"] for goal in completed["items"]] == ["Tiny"]
    assert [goal["title"] for goal in active["items"]] == ["Huge"]
    assert (active["active_count"], active["completed_count"]) == (1, 1)


def test_validation_messages_have_no_library_prefix(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.post(
        f"{API}/activities", headers=auth_headers, json=make_activity(start="10:00", end="09:00")
    )
    messages = list(response.json()["errors"].values())
    assert messages == ["End time must be after the start time."]


def test_deleting_an_account_removes_every_row(
    client: TestClient, auth_headers: dict[str, str], user_credentials: dict[str, str]
) -> None:
    from app.modules.activities.models import Activity
    from app.modules.goals.models import Goal

    from tests.conftest_db import session_scope

    _create(client, auth_headers)
    client.post(
        f"{API}/goals",
        headers=auth_headers,
        json={"title": "Ship it", "goal_type": "Hours", "target_value": 5},
    )
    client.request(
        "DELETE",
        f"{API}/settings/account",
        headers=auth_headers,
        json={"password": user_credentials["password"], "confirmation": "DELETE"},
    )
    with session_scope() as db:
        assert db.query(Activity).count() == 0
        assert db.query(Goal).count() == 0


def test_weekly_trend_is_not_judged_against_a_full_week(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    """On a Tuesday, 'hours are down 70%' only because it is Tuesday is noise."""
    from app.modules.review import service as review_service

    today = app_today()
    last_monday = today - timedelta(days=today.weekday() + 7)
    tuesday = last_monday + timedelta(days=1)
    previous_monday = last_monday - timedelta(days=7)
    for offset in range(5):  # Mon to Fri, one hour each
        _create(client, auth_headers, day=previous_monday + timedelta(days=offset))
    _create(client, auth_headers, day=last_monday)

    def fake_today(_timezone: str | None) -> date:
        return tuesday

    monkeypatch.setattr(review_service, "today_in_timezone", fake_today)
    review = client.get(f"{API}/review/weekly", headers=auth_headers).json()["data"]
    assert not any("down" in item["title"] for item in review["suggestions"])
    assert review["previous_to_date"]["total_hours"] == 2.0
    assert review["previous"]["total_hours"] == 5.0
