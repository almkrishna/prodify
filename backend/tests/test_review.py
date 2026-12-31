from fastapi.testclient import TestClient

from tests.helpers import days_ago, make_activity


def _log(client: TestClient, headers: dict[str, str], **kwargs) -> dict:
    response = client.post("/api/v1/activities", headers=headers, json=make_activity(**kwargs))
    assert response.status_code == 201, response.text
    return response.json()["data"]


def test_weekly_review_empty_user_gets_start_suggestion(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    response = client.get("/api/v1/review/weekly", headers=auth_headers)
    assert response.status_code == 200, response.text
    data = response.json()["data"]
    assert data["current"]["sessions"] == 0
    kinds = {item["kind"] for item in data["suggestions"]}
    assert "consistency" in kinds
    assert "start" in kinds


def test_weekly_review_stats_and_practice_suggestion(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    for offset in (0, 1, 2):
        _log(client, auth_headers, subject="SQL", day=days_ago(offset), focus=4, takeaway="x")
    _log(client, auth_headers, activity_type="Coding", name="Python drills", subject="Python")

    data = client.get("/api/v1/review/weekly", headers=auth_headers).json()["data"]
    assert data["current"]["sessions"] >= 1
    assert data["current"]["takeaways_written"] >= 1
    assert data["target_days"] == 5
    kinds = {item["kind"] for item in data["suggestions"]}
    assert "practice" in kinds  # SQL studied 3x, never coded
    practice = next(item for item in data["suggestions"] if item["kind"] == "practice")
    assert "Sql" in practice["title"] or "SQL" in practice["title"].upper()
    assert all(
        item["action_path"] in (None, "/activities", "/settings") for item in data["suggestions"]
    )


def test_review_prompts_follow_3_7_30_schedule(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    due_three = _log(client, auth_headers, day=days_ago(3), takeaway="Joins before filters")
    due_seven = _log(client, auth_headers, day=days_ago(8), takeaway="Indexes speed lookups")
    _log(client, auth_headers, day=days_ago(1), takeaway="Too fresh")
    _log(client, auth_headers, day=days_ago(5), takeaway=None)

    response = client.get("/api/v1/review/prompts", headers=auth_headers)
    assert response.status_code == 200
    prompts = response.json()["data"]
    by_id = {item["activity_id"]: item for item in prompts["items"]}
    assert prompts["total_due"] == 2
    assert by_id[due_three["id"]]["stage_days"] == 3
    assert by_id[due_seven["id"]]["stage_days"] == 3  # earliest unreviewed stage first

    record = client.post(
        "/api/v1/review/prompts",
        headers=auth_headers,
        json={"activity_id": due_seven["id"], "stage_days": 3, "recall_rating": 3},
    )
    assert record.status_code == 201

    prompts = client.get("/api/v1/review/prompts", headers=auth_headers).json()["data"]
    # Answered late, so the next stage waits its full gap instead of being due right away.
    assert [item["activity_id"] for item in prompts["items"]] == [due_three["id"]]
    assert prompts["next_due_date"] is not None

    duplicate = client.post(
        "/api/v1/review/prompts",
        headers=auth_headers,
        json={"activity_id": due_seven["id"], "stage_days": 3, "recall_rating": 1},
    )
    assert duplicate.status_code == 409

    dashboard = client.get("/api/v1/dashboard", headers=auth_headers).json()["data"]
    assert dashboard["due_reviews"] == 1


def test_cannot_review_activity_without_takeaway(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    plain = _log(client, auth_headers, day=days_ago(4))
    response = client.post(
        "/api/v1/review/prompts",
        headers=auth_headers,
        json={"activity_id": plain["id"], "stage_days": 3, "recall_rating": 2},
    )
    assert response.status_code == 404


def test_invalid_stage_rejected(client: TestClient, auth_headers: dict[str, str]) -> None:
    item = _log(client, auth_headers, day=days_ago(4), takeaway="x")
    response = client.post(
        "/api/v1/review/prompts",
        headers=auth_headers,
        json={"activity_id": item["id"], "stage_days": 5, "recall_rating": 2},
    )
    assert response.status_code == 422


def test_spellings_of_a_subject_are_one_subject(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    for offset, subject in enumerate(["sql", "SQL", "SQL"]):
        _log(client, auth_headers, day=days_ago(offset), subject=subject)

    review = client.get("/api/v1/review/weekly", headers=auth_headers).json()["data"]
    assert "Practise SQL" in [item["title"] for item in review["suggestions"]]
