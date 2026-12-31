from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository
from app.modules.auth.schemas import AuthTokenResponse, AuthUserResponse, RegisterRequest


class AuthService:
    def __init__(self, user_repository: UserRepository) -> None:
        self.user_repository = user_repository

    def register(self, payload: RegisterRequest) -> User:
        existing_user = self.user_repository.get_by_email(payload.email)
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        return self.user_repository.create(
            name=payload.name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            timezone=self._safe_timezone(payload.timezone),
        )

    @staticmethod
    def _safe_timezone(timezone: str | None) -> str:
        """Use the browser-reported zone when valid; never block registration on it."""
        candidate = (timezone or "").strip()
        if not candidate:
            return "UTC"
        if candidate.upper() == "UTC":
            return "UTC"
        try:
            ZoneInfo(candidate)
        except (ZoneInfoNotFoundError, ValueError):
            return "UTC"
        return candidate

    def login(self, *, email: str, password: str) -> AuthTokenResponse:
        user = self.user_repository.get_by_email(email)
        if user is None or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        self.user_repository.update_last_login(user)
        access_token = create_access_token(subject=str(user.id), password_hash=user.password_hash)

        return AuthTokenResponse(
            access_token=access_token,
            expires_in=get_settings().access_token_expire_minutes * 60,
            user=AuthUserResponse.model_validate(user),
        )
