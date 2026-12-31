import httpx
import pytest
from app.modules.integrations import service as github_service
from fastapi.testclient import TestClient

from tests.helpers import make_activity


def test_preferences_update_and_validation(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    ok = client.put(
        "/api/v1/settings/preferences",
        headers=auth_headers,
        json={
            "theme_preference": "dark",
            "timezone": "Asia/Kolkata",
            "weekly_target_days": 3,
            "github_username": "@almkrishna",
        },
    )
    assert ok.status_code == 200, ok.text
    data = ok.json()["data"]
    assert data["weekly_target_days"] == 3
    assert data["github_username"] == "almkrishna"

    me = client.get("/api/v1/auth/me", headers=auth_headers).json()["data"]
    assert me["timezone"] == "Asia/Kolkata"
    assert me["weekly_target_days"] == 3

    bad_tz = client.put(
        "/api/v1/settings/preferences",
        headers=auth_headers,
        json={"theme_preference": "dark", "timezone": "Mars/Olympus", "weekly_target_days": 3},
    )
    assert bad_tz.status_code == 422

    bad_target = client.put(
        "/api/v1/settings/preferences",
        headers=auth_headers,
        json={"theme_preference": "dark", "timezone": "UTC", "weekly_target_days": 9},
    )
    assert bad_target.status_code == 422

    bad_username = client.put(
        "/api/v1/settings/preferences",
        headers=auth_headers,
        json={
            "theme_preference": "dark",
            "timezone": "UTC",
            "weekly_target_days": 3,
            "github_username": "../evil",
        },
    )
    assert bad_username.status_code == 422


def test_export_json_and_csv(client: TestClient, auth_headers: dict[str, str]) -> None:
    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(name="=HYPERLINK(1)", takeaway="Learned CSV safety"),
    )

    exported = client.get("/api/v1/settings/export", headers=auth_headers)
    assert exported.status_code == 200
    data = exported.json()["data"]
    assert len(data["activities"]) == 1
    assert data["activities"][0]["takeaway"] == "Learned CSV safety"

    csv_response = client.get("/api/v1/settings/export.csv", headers=auth_headers)
    assert csv_response.status_code == 200
    assert csv_response.headers["content-type"].startswith("text/csv")
    assert "attachment" in csv_response.headers["content-disposition"]
    lines = csv_response.text.strip().splitlines()
    assert lines[0].startswith("id,activity_date,start_time")
    assert len(lines) == 2
    assert "'=HYPERLINK(1)" in lines[1]  # formula injection neutralised


def test_delete_account_requires_confirmation(
    client: TestClient, auth_headers: dict[str, str], user_credentials: dict[str, str]
) -> None:
    wrong = client.request(
        "DELETE",
        "/api/v1/settings/account",
        headers=auth_headers,
        json={"password": user_credentials["password"], "confirmation": "yes"},
    )
    assert wrong.status_code == 422

    ok = client.request(
        "DELETE",
        "/api/v1/settings/account",
        headers=auth_headers,
        json={"password": user_credentials["password"], "confirmation": "DELETE"},
    )
    assert ok.status_code == 204
    assert client.get("/api/v1/auth/me", headers=auth_headers).status_code == 401


def test_github_suggestions_require_username(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.get("/api/v1/integrations/github/suggestions", headers=auth_headers)
    assert response.status_code == 422


def _set_github_username(client: TestClient, headers: dict[str, str]) -> None:
    response = client.put(
        "/api/v1/settings/preferences",
        headers=headers,
        json={
            "theme_preference": "dark",
            "timezone": "UTC",
            "weekly_target_days": 5,
            "github_username": "octocat",
        },
    )
    assert response.status_code == 200


def test_github_suggestions_group_commits_and_skip_logged(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    _set_github_username(client, auth_headers)
    from datetime import UTC, datetime, timedelta

    now = datetime.now(UTC)
    day = (now - timedelta(days=1)).replace(hour=10, minute=0)
    events = [
        {
            "type": "PushEvent",
            "repo": {"name": "octocat/hello"},
            "created_at": day.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "payload": {"commits": [{"message": "Add README\n\nbody"}, {"message": "Fix typo"}]},
        },
        {
            "type": "PushEvent",
            "repo": {"name": "octocat/hello"},
            "created_at": (day + timedelta(hours=2)).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "payload": {"commits": [{"message": "Refactor"}]},
        },
        {
            "type": "WatchEvent",
            "repo": {"name": "octocat/other"},
            "created_at": day.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "payload": {},
        },
        {
            "type": "PushEvent",
            "repo": {"name": "octocat/old"},
            "created_at": (now - timedelta(days=40)).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "payload": {"commits": [{"message": "ancient"}]},
        },
    ]

    captured: dict = {}

    def fake_get(url: str, **kwargs):  # noqa: ANN003
        captured["url"] = url
        return httpx.Response(200, json=events, request=httpx.Request("GET", url))

    monkeypatch.setattr(github_service.httpx, "get", fake_get)

    response = client.get("/api/v1/integrations/github/suggestions", headers=auth_headers)
    assert response.status_code == 200, response.text
    assert captured["url"] == "https://api.github.com/users/octocat/events/public"
    data = response.json()["data"]
    assert data["username"] == "octocat"
    assert len(data["items"]) == 1
    suggestion = data["items"][0]
    assert suggestion["repository"] == "octocat/hello"
    assert suggestion["commit_count"] == 3
    assert suggestion["messages"] == ["Add README", "Fix typo", "Refactor"]
    assert suggestion["first_commit_time"] == "10:00"
    assert suggestion["last_commit_time"] == "12:00"

    # Log it, then it disappears from suggestions.
    logged = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(
            activity_type="Coding",
            name="octocat/hello",
            day=day.date(),
            external_ref=suggestion["external_ref"],
        ),
    )
    assert logged.status_code == 201
    again = client.get("/api/v1/integrations/github/suggestions", headers=auth_headers)
    assert again.json()["data"]["items"] == []


def test_github_errors_are_translated(
    client: TestClient, auth_headers: dict[str, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    _set_github_username(client, auth_headers)

    def not_found(url: str, **kwargs):  # noqa: ANN003
        return httpx.Response(404, json={}, request=httpx.Request("GET", url))

    monkeypatch.setattr(github_service.httpx, "get", not_found)
    assert (
        client.get("/api/v1/integrations/github/suggestions", headers=auth_headers).status_code
        == 422
    )

    def rate_limited(url: str, **kwargs):  # noqa: ANN003
        return httpx.Response(403, json={}, request=httpx.Request("GET", url))

    monkeypatch.setattr(github_service.httpx, "get", rate_limited)
    assert (
        client.get("/api/v1/integrations/github/suggestions", headers=auth_headers).status_code
        == 503
    )

    def network_error(url: str, **kwargs):  # noqa: ANN003
        raise httpx.ConnectError("boom")

    monkeypatch.setattr(github_service.httpx, "get", network_error)
    assert (
        client.get("/api/v1/integrations/github/suggestions", headers=auth_headers).status_code
        == 503
    )
