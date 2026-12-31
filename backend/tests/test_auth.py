from fastapi.testclient import TestClient


def test_register_login_and_me(client: TestClient, user_credentials: dict[str, str]) -> None:
    register = client.post("/api/v1/auth/register", json=user_credentials)
    assert register.status_code == 201
    body = register.json()["data"]
    assert body["email"] == user_credentials["email"]
    assert body["weekly_target_days"] == 5
    assert "password" not in body and "password_hash" not in body

    login = client.post(
        "/api/v1/auth/login",
        json={"email": user_credentials["email"], "password": user_credentials["password"]},
    )
    assert login.status_code == 200
    data = login.json()["data"]
    assert data["token_type"] == "Bearer"
    assert data["expires_in"] > 0

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data['access_token']}"})
    assert me.status_code == 200
    assert me.json()["data"]["name"] == "Ada Lovelace"


def test_duplicate_email_is_rejected(client: TestClient, user_credentials: dict[str, str]) -> None:
    assert client.post("/api/v1/auth/register", json=user_credentials).status_code == 201
    duplicate = client.post(
        "/api/v1/auth/register", json={**user_credentials, "email": "ADA@example.com"}
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["success"] is False


def test_weak_password_is_rejected(client: TestClient, user_credentials: dict[str, str]) -> None:
    response = client.post(
        "/api/v1/auth/register", json={**user_credentials, "password": "abcdefgh"}
    )
    assert response.status_code == 422
    assert "password" in response.json()["errors"]


def test_wrong_password_returns_generic_error(
    client: TestClient, user_credentials: dict[str, str]
) -> None:
    client.post("/api/v1/auth/register", json=user_credentials)
    response = client.post(
        "/api/v1/auth/login", json={"email": user_credentials["email"], "password": "Wrong1234!"}
    )
    assert response.status_code == 401
    assert response.json()["message"] == "Invalid email or password."


def test_protected_route_requires_token(client: TestClient) -> None:
    assert client.get("/api/v1/dashboard").status_code == 401
    assert (
        client.get("/api/v1/dashboard", headers={"Authorization": "Bearer nope"}).status_code == 401
    )


def test_login_is_rate_limited(client: TestClient, user_credentials: dict[str, str]) -> None:
    client.post("/api/v1/auth/register", json=user_credentials)
    bad = {"email": user_credentials["email"], "password": "Wrong1234!"}
    statuses = [client.post("/api/v1/auth/login", json=bad).status_code for _ in range(12)]
    assert statuses[:10] == [401] * 10
    assert statuses[10] == 429
    assert statuses[11] == 429


def test_security_headers_present(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert "default-src 'none'" in response.headers["content-security-policy"]


def test_password_change_invalidates_old_token(
    client: TestClient, auth_headers: dict[str, str], user_credentials: dict[str, str]
) -> None:
    response = client.put(
        "/api/v1/settings/password",
        headers=auth_headers,
        json={"current_password": user_credentials["password"], "new_password": "NewSecret9!"},
    )
    assert response.status_code == 200
    new_token = response.json()["data"]["access_token"]

    assert client.get("/api/v1/auth/me", headers=auth_headers).status_code == 401
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code
        == 200
    )


def test_register_captures_browser_timezone(client: TestClient) -> None:
    good = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Tz User",
            "email": "tz@example.com",
            "password": "Zoned123!",
            "timezone": "Asia/Kolkata",
        },
    )
    assert good.status_code == 201
    assert good.json()["data"]["timezone"] == "Asia/Kolkata"

    bad = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Tz User",
            "email": "tz2@example.com",
            "password": "Zoned123!",
            "timezone": "Mars/Olympus",
        },
    )
    assert bad.status_code == 201
    assert bad.json()["data"]["timezone"] == "UTC"
