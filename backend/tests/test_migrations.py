"""The migrations must build the same schema as the models, and undo cleanly."""

import sqlite3
from pathlib import Path

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from app.core.config import get_settings
from app.core.database import Base
from sqlalchemy import create_engine

BACKEND = Path(__file__).resolve().parent.parent


@pytest.fixture
def migration(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):  # noqa: ANN201
    path = tmp_path / "migrated.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{path.as_posix()}")
    get_settings.cache_clear()
    config = Config(str(BACKEND / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND / "alembic"))
    yield config, path
    monkeypatch.undo()
    get_settings.cache_clear()


def test_migrations_match_the_models(migration) -> None:  # noqa: ANN001
    config, path = migration
    command.upgrade(config, "head")
    engine = create_engine(f"sqlite:///{path.as_posix()}")
    with engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), Base.metadata)
    engine.dispose()
    assert differences == []


def test_latest_migration_round_trip_keeps_the_newest_answer(migration) -> None:  # noqa: ANN001
    config, path = migration
    command.upgrade(config, "head")
    db = sqlite3.connect(path)
    db.execute(
        "INSERT INTO users (id, name, email, password_hash, theme_preference, timezone)"
        " VALUES (1, 'A', 'a@b.c', 'x', 'dark', 'UTC')"
    )
    db.execute(
        "INSERT INTO activities (id, user_id, activity_type, activity_name, activity_date,"
        " start_time, end_time, duration_minutes)"
        " VALUES (1, 1, 'Study', 'SQL', '2026-01-01', '09:00', '10:00', 60)"
    )
    for rating in (1, 3):
        db.execute(
            "INSERT INTO activity_reviews (user_id, activity_id, stage_days, recall_rating)"
            " VALUES (1, 1, 3, ?)",
            (rating,),
        )
    db.commit()
    db.close()

    command.downgrade(config, "20261018_0006")
    command.upgrade(config, "head")
    db = sqlite3.connect(path)
    assert db.execute("SELECT recall_rating FROM activity_reviews").fetchall() == [(3,)]
    assert db.execute("SELECT COUNT(*) FROM activities").fetchone() == (1,)
    db.close()
