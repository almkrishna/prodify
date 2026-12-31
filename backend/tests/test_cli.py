import sqlite3
from pathlib import Path

import pytest
from app import cli
from app.modules.auth.models import User
from fastapi.testclient import TestClient

from tests.conftest_db import session_scope

API = "/api/v1"


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    response = client.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['data']['access_token']}"}


def test_seed_demo_fills_every_page_and_can_be_repeated(client: TestClient) -> None:
    for _ in range(2):
        with session_scope() as db:
            cli.seed_demo(db, timezone="Asia/Kolkata")
    with session_scope() as db:
        assert db.query(User).count() == 1

    headers = _login(client, cli.DEMO_EMAIL, cli.DEMO_PASSWORD)

    def data(path: str) -> dict:
        response = client.get(f"{API}/{path}", headers=headers)
        assert response.status_code == 200, (path, response.text)
        return response.json()["data"]

    dashboard = data("dashboard")
    assert dashboard["streak"]["current"] >= 3
    assert dashboard["goal_progress"]["active_goals"] >= 1
    assert data("activities")["total"] > 40
    assert data("analytics/comparison?range=90d")["items"]
    assert data("analytics/languages?range=90d")["items"]
    assert len(data("goals")["items"]) == 3


def test_reset_password_signs_out_and_applies_the_policy(
    client: TestClient, auth_headers: dict[str, str], user_credentials: dict[str, str]
) -> None:
    email = user_credentials["email"]
    with session_scope() as db:
        with pytest.raises(ValueError):
            cli.reset_password(db, email=email, password="onlyletters")
        with pytest.raises(ValueError):
            cli.reset_password(db, email="nobody@example.com", password="Brand-new-1")
        cli.reset_password(db, email=email.upper(), password="Brand-new-1")
    assert client.get(f"{API}/auth/me", headers=auth_headers).status_code == 401
    _login(client, email, "Brand-new-1")


def test_backup_copies_the_database_and_keeps_the_last_ten(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    source = tmp_path / "prodify.db"
    db = sqlite3.connect(source)
    db.execute("CREATE TABLE notes (body TEXT)")
    db.execute("INSERT INTO notes VALUES ('keep me')")
    db.commit()
    db.close()

    settings = cli.get_settings().model_copy(update={"database_url": f"sqlite:///{source}"})
    monkeypatch.setattr(cli, "get_settings", lambda: settings)
    folder = tmp_path / "backups"
    for _ in range(12):
        target = cli.backup_database(folder)
    assert target is not None
    assert len(list(folder.glob("*.db"))) == cli.KEEP_BACKUPS
    copy = sqlite3.connect(target)
    assert copy.execute("SELECT body FROM notes").fetchall() == [("keep me",)]
    copy.close()


def test_backup_without_a_database_file_is_a_no_op(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = cli.get_settings().model_copy(update={"database_url": "sqlite:///:memory:"})
    monkeypatch.setattr(cli, "get_settings", lambda: settings)
    assert cli.backup_database() is None
