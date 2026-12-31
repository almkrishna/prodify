from collections.abc import Generator

from sqlalchemy import BigInteger, Integer, create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

# BigInteger on MySQL, plain INTEGER on SQLite so autoincrement primary keys work there too.
PrimaryKeyInteger = BigInteger().with_variant(Integer, "sqlite")


class Base(DeclarativeBase):
    pass


settings = get_settings()


def build_engine(database_url: str):
    if database_url.startswith("sqlite"):
        engine = create_engine(
            database_url,
            connect_args={"check_same_thread": False},
            pool_pre_ping=True,
        )
        on_disk = make_url(database_url).database not in (None, "", ":memory:")

        @event.listens_for(engine, "connect")
        def configure_sqlite(dbapi_connection, _connection_record) -> None:  # noqa: ANN001
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            # Wait for a competing writer instead of failing with "database is locked".
            cursor.execute("PRAGMA busy_timeout=5000")
            if on_disk:
                cursor.execute("PRAGMA journal_mode=WAL")
                cursor.execute("PRAGMA synchronous=NORMAL")
            cursor.close()

        return engine

    return create_engine(database_url, pool_pre_ping=True, pool_recycle=1800)


engine = build_engine(settings.database_url)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def get_db() -> Generator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
