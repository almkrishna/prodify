from fastapi.testclient import TestClient

from tests.helpers import days_ago, make_activity


def test_create_list_update_delete_activity(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    created = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(takeaway="  Window functions   partition  rows "),
    )
    assert created.status_code == 201, created.text
    activity = created.json()["data"]
    assert activity["duration_minutes"] == 60
    assert activity["takeaway"] == "Window functions partition rows"
    assert activity["source"] == "manual"

    listed = client.get("/api/v1/activities", headers=auth_headers)
    assert listed.status_code == 200
    assert listed.json()["data"]["total"] == 1

    updated = client.put(
        f"/api/v1/activities/{activity['id']}",
        headers=auth_headers,
        json={"end_time": "10:45", "takeaway": "Ranking vs dense_rank"},
    )
    assert updated.status_code == 200
    assert updated.json()["data"]["duration_minutes"] == 105
    assert updated.json()["data"]["takeaway"] == "Ranking vs dense_rank"

    deleted = client.delete(f"/api/v1/activities/{activity['id']}", headers=auth_headers)
    assert deleted.status_code == 204
    assert client.get("/api/v1/activities", headers=auth_headers).json()["data"]["total"] == 0


def test_end_before_start_is_rejected(client: TestClient, auth_headers: dict[str, str]) -> None:
    response = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(start="10:00", end="09:00"),
    )
    assert response.status_code == 422


def test_future_date_is_rejected(client: TestClient, auth_headers: dict[str, str]) -> None:
    response = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(day=days_ago(-5)),
    )
    assert response.status_code == 422


def test_external_ref_is_unique_per_user(client: TestClient, auth_headers: dict[str, str]) -> None:
    payload = make_activity(
        activity_type="Coding", name="prodify", external_ref="github:almkrishna/prodify@2026-10-17"
    )
    first = client.post("/api/v1/activities", headers=auth_headers, json=payload)
    assert first.status_code == 201
    assert first.json()["data"]["source"] == "github"
    second = client.post("/api/v1/activities", headers=auth_headers, json=payload)
    assert second.status_code == 409


def test_malformed_external_ref_is_rejected(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(external_ref="<script>alert(1)</script>"),
    )
    assert response.status_code == 422


def test_defaults_return_last_used_values(client: TestClient, auth_headers: dict[str, str]) -> None:
    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(name="Old", subject="Math", day=days_ago(3)),
    )
    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(name="Newest", subject="SQL", day=days_ago(1)),
    )
    coding = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(activity_type="Coding", name="LeetCode", subject=None),
    ).json()["data"]
    client.post(
        f"/api/v1/activities/{coding['id']}/coding",
        headers=auth_headers,
        json={"language": "Python", "platform": "LeetCode", "problems_solved": 2},
    )

    response = client.get("/api/v1/activities/defaults", headers=auth_headers)
    assert response.status_code == 200
    defaults = {item["activity_type"]: item for item in response.json()["data"]}
    assert defaults["Study"]["activity_name"] == "Newest"
    assert defaults["Study"]["subject"] == "SQL"
    assert defaults["Coding"]["language"] == "Python"


def test_users_cannot_see_each_others_activities(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    mine = client.post("/api/v1/activities", headers=auth_headers, json=make_activity()).json()[
        "data"
    ]

    other = {"name": "Grace Hopper", "email": "grace@example.com", "password": "Cobol1959!"}
    client.post("/api/v1/auth/register", json=other)
    token = client.post(
        "/api/v1/auth/login", json={"email": other["email"], "password": other["password"]}
    ).json()["data"]["access_token"]
    other_headers = {"Authorization": f"Bearer {token}"}

    assert client.get("/api/v1/activities", headers=other_headers).json()["data"]["total"] == 0
    assert (
        client.put(
            f"/api/v1/activities/{mine['id']}", headers=other_headers, json={"notes": "hijack"}
        ).status_code
        == 404
    )
    assert (
        client.delete(f"/api/v1/activities/{mine['id']}", headers=other_headers).status_code == 404
    )
