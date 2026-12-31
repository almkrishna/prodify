from fastapi.testclient import TestClient

from tests.helpers import days_ago, make_activity


def test_goal_progress_is_derived_from_activities(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    goal = client.post(
        "/api/v1/goals",
        headers=auth_headers,
        json={"title": "10 hours of SQL", "goal_type": "Hours", "target_value": 10},
    )
    assert goal.status_code == 201, goal.text
    assert goal.json()["data"]["completion_percentage"] == 0

    client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(start="08:00", end="13:00"),
    )
    listed = client.get("/api/v1/goals", headers=auth_headers).json()["data"]
    assert listed["items"][0]["progress_value"] == 5.0
    assert listed["items"][0]["completion_percentage"] == 50.0

    dashboard = client.get("/api/v1/dashboard", headers=auth_headers).json()["data"]
    assert dashboard["goal_progress"] == {"completed": 50.0, "active_goals": 1}


def test_analytics_endpoints_return_shapes(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    client.post("/api/v1/activities", headers=auth_headers, json=make_activity())
    coding = client.post(
        "/api/v1/activities",
        headers=auth_headers,
        json=make_activity(activity_type="Coding", name="Drills", day=days_ago(2), subject=None),
    ).json()["data"]
    client.post(
        f"/api/v1/activities/{coding['id']}/coding",
        headers=auth_headers,
        json={"language": "Python", "platform": "LeetCode", "problems_solved": 3},
    )

    for path in ("study", "coding", "comparison", "subjects", "languages", "heatmap"):
        response = client.get(f"/api/v1/analytics/{path}?range=7d", headers=auth_headers)
        assert response.status_code == 200, (path, response.text)
        assert isinstance(response.json()["data"]["items"], list)

    insights = client.get("/api/v1/analytics/insights?range=7d", headers=auth_headers)
    assert insights.status_code == 200
    summary = insights.json()["data"]["summary"]
    assert summary["most_studied_subject"] == "SQL"
    languages = client.get("/api/v1/analytics/languages?range=7d", headers=auth_headers).json()
    assert languages["data"]["items"][0]["language"] == "Python"
    assert languages["data"]["items"][0]["problems_solved"] == 3
