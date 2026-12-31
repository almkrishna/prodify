import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("JWT_SECRET_KEY", "unit-test-secret-key-that-is-long-enough-123456")

import bcrypt  # noqa: E402
from app.core import security  # noqa: E402
from app.core.database import Base  # noqa: E402
from app.core.dependencies import database_session  # noqa: E402
from app.main import app  # noqa: E402

from tests.conftest_db import TestingSessionLocal, engine  # noqa: E402


def override_database_session() -> Generator[Session]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[database_session] = override_database_session


@pytest.fixture(autouse=True, scope="session")
def cheap_password_hashing() -> Generator[None]:
    """Real bcrypt at its lowest cost: same code path, without 0.2 s per sign-up."""
    patch = pytest.MonkeyPatch()
    real_gensalt = bcrypt.gensalt
    patch.setattr(security.bcrypt, "gensalt", lambda: real_gensalt(4))
    yield
    patch.undo()


@pytest.fixture(autouse=True)
def reset_database() -> Generator[None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    app.state.rate_limiter.reset()
    yield


@pytest.fixture
def client() -> Generator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def user_credentials() -> dict[str, str]:
    return {"name": "Ada Lovelace", "email": "ada@example.com", "password": "Analytical1!"}


@pytest.fixture
def auth_headers(client: TestClient, user_credentials: dict[str, str]) -> dict[str, str]:
    register = client.post("/api/v1/auth/register", json=user_credentials)
    assert register.status_code == 201, register.text
    login = client.post(
        "/api/v1/auth/login",
        json={"email": user_credentials["email"], "password": user_credentials["password"]},
    )
    assert login.status_code == 200, login.text
    token = login.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}
