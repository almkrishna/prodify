from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

APP_VERSION = "1.2.0"
BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_JWT_SECRET = "change-this-secret-before-production"
SQLITE_PREFIX = "sqlite:///"


def resolve_sqlite_url(url: str) -> str:
    """Anchor a relative SQLite path to backend/ so the working directory does not matter."""
    if not url.startswith(SQLITE_PREFIX):
        return url
    raw_path, separator, query = url[len(SQLITE_PREFIX) :].partition("?")
    if not raw_path or raw_path == ":memory:" or raw_path.startswith("file:"):
        return url
    if Path(raw_path).is_absolute():
        return url
    return f"{SQLITE_PREFIX}{(BACKEND_DIR / raw_path).resolve().as_posix()}{separator}{query}"


class Settings(BaseSettings):
    app_name: str = "Prodify"
    app_env: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"
    database_url: str = Field(
        default="sqlite:///./prodify.db",
        validation_alias="DATABASE_URL",
    )
    cors_origins_raw: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173",
        validation_alias="CORS_ORIGINS",
    )
    allowed_hosts_raw: str = Field(default="", validation_alias="ALLOWED_HOSTS")
    jwt_secret_key: str = Field(default=DEFAULT_JWT_SECRET, validation_alias="JWT_SECRET_KEY")
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, ge=5)
    session_max_days: int = Field(default=30, ge=1, le=365, validation_alias="SESSION_MAX_DAYS")
    auth_rate_limit_attempts: int = Field(default=10, validation_alias="AUTH_RATE_LIMIT_ATTEMPTS")
    auth_rate_limit_window_seconds: int = Field(
        default=60, validation_alias="AUTH_RATE_LIMIT_WINDOW_SECONDS"
    )
    github_api_base_url: str = Field(
        default="https://api.github.com",
        validation_alias="GITHUB_API_BASE_URL",
    )

    @field_validator("database_url")
    @classmethod
    def anchor_sqlite_path(cls, value: str) -> str:
        return resolve_sqlite_url(value)

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def allowed_hosts(self) -> list[str]:
        return [host.strip() for host in self.allowed_hosts_raw.split(",") if host.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() in {"production", "prod"}

    @property
    def debug_enabled(self) -> bool:
        """DEBUG defaults to true, so production must never honour it by accident."""
        return self.debug and not self.is_production

    @property
    def uses_default_secret(self) -> bool:
        return self.jwt_secret_key == DEFAULT_JWT_SECRET or len(self.jwt_secret_key) < 32

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
