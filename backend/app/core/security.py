import hashlib
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from typing import Any

import bcrypt
import jwt
from jwt import InvalidTokenError

from app.core.config import get_settings

MAX_PASSWORD_BYTES = 72  # hard limit of bcrypt


def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


@lru_cache
def _decoy_hash() -> str:
    return hash_password("no-such-user")


def burn_password_check(plain_password: str) -> None:
    """Spend the time of a real check, so timing does not reveal which emails exist."""
    verify_password(plain_password, _decoy_hash())


def validate_password_strength(value: str) -> str:
    """The one password policy, shared by registration and password change."""
    if value.strip() != value:
        raise ValueError("Password cannot start or end with spaces.")
    if value.isdigit() or value.isalpha():
        raise ValueError("Password must mix letters with numbers or symbols.")
    if len(value.encode("utf-8")) > MAX_PASSWORD_BYTES:
        raise ValueError("Password is too long. Accented letters and emoji count more than once.")
    return value


def token_fingerprint(password_hash: str) -> str:
    """Short, non-reversible fingerprint of the password hash.

    It is embedded in every access token so that changing the password
    invalidates all previously issued tokens without server-side state.
    """
    return hashlib.sha256(password_hash.encode("utf-8")).hexdigest()[:16]


def create_access_token(
    subject: str,
    *,
    password_hash: str,
    expires_delta: timedelta | None = None,
    signed_in_at: datetime | None = None,
) -> str:
    """Issue an access token.

    `signed_in_at` is when the user last typed their password. Renewals pass the
    original value through, which caps how long a session can be kept alive.
    """
    settings = get_settings()
    now = datetime.now(UTC)
    signed_in_at = signed_in_at or now
    session_end = signed_in_at + timedelta(days=settings.session_max_days)
    expires_at = min(
        now + (expires_delta or timedelta(minutes=settings.access_token_expire_minutes)),
        session_end,
    )
    payload: dict[str, Any] = {
        "sub": subject,
        "exp": expires_at,
        "iat": now,
        "auth_time": int(signed_in_at.timestamp()),
        "type": "access",
        "ver": token_fingerprint(password_hash),
    }

    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any] | None:
    settings = get_settings()

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp", "sub", "iat"]},
        )
    except InvalidTokenError:
        return None

    if payload.get("type") != "access":
        return None

    return payload


def token_signed_in_at(payload: dict[str, Any]) -> datetime:
    """Tokens from before 1.2 have no auth_time; their issue time is the sign-in time."""
    return datetime.fromtimestamp(int(payload.get("auth_time") or payload["iat"]), UTC)
