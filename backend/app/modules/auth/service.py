from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.core.security import (
    burn_password_check,
    create_access_token,
    hash_password,
    verify_password,
)
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository
from app.modules.auth.schemas import AuthTokenResponse, AuthUserResponse, RegisterRequest
from app.shared.dates import is_valid_timezone


class AuthService:
    def __init__(self, user_repository: UserRepository) -> None:
        self.user_repository = user_repository

    def register(self, payload: RegisterRequest) -> User:
        email_taken = HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
        if self.user_repository.get_by_email(payload.email) is not None:
            raise email_taken

        try:
            return self.user_repository.create(
                name=payload.name,
                email=payload.email,
                password_hash=hash_password(payload.password),
                timezone=self._safe_timezone(payload.timezone),
            )
        except IntegrityError as exc:  # a double click registered the same email in between
            self.user_repository.db.rollback()
            raise email_taken from exc

    @staticmethod
    def _safe_timezone(timezone: str | None) -> str:
        """Use the browser-reported zone when valid; never block registration on it."""
        candidate = (timezone or "").strip()
        if not candidate or candidate.upper() == "UTC" or not is_valid_timezone(candidate):
            return "UTC"
        return candidate

    def login(self, *, email: str, password: str) -> AuthTokenResponse:
        user = self.user_repository.get_by_email(email)
        if user is None:
            burn_password_check(password)
        if user is None or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        self.user_repository.update_last_login(user)
        return self._issue_token(user)

    def renew(self, *, user: User, signed_in_at: datetime) -> AuthTokenResponse:
        """Swap a still-valid token for a fresh one without extending the session cap."""
        return self._issue_token(user, signed_in_at=signed_in_at)

    @staticmethod
    def _issue_token(user: User, *, signed_in_at: datetime | None = None) -> AuthTokenResponse:
        return AuthTokenResponse(
            access_token=create_access_token(
                subject=str(user.id), password_hash=user.password_hash, signed_in_at=signed_in_at
            ),
            expires_in=get_settings().access_token_expire_minutes * 60,
            user=AuthUserResponse.model_validate(user),
        )
