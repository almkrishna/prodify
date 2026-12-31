from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import (
    AuthenticatedSession,
    database_session,
    get_current_session,
    get_current_user,
)
from app.modules.auth.models import User
from app.modules.auth.repository import UserRepository
from app.modules.auth.schemas import (
    AuthTokenResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)
from app.modules.auth.service import AuthService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_service(db: Annotated[Session, Depends(database_session)]) -> AuthService:
    return AuthService(UserRepository(db))


@router.post(
    "/register",
    response_model=ApiSuccessResponse[UserResponse],
    status_code=status.HTTP_201_CREATED,
)
def register(
    payload: RegisterRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> ApiSuccessResponse[UserResponse]:
    user = auth_service.register(payload)
    return ApiSuccessResponse(data=UserResponse.model_validate(user))


@router.post("/login", response_model=ApiSuccessResponse[AuthTokenResponse])
def login(
    payload: LoginRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> ApiSuccessResponse[AuthTokenResponse]:
    session = auth_service.login(email=payload.email, password=payload.password)
    return ApiSuccessResponse(data=session)


@router.post("/refresh", response_model=ApiSuccessResponse[AuthTokenResponse])
def refresh(
    session: Annotated[AuthenticatedSession, Depends(get_current_session)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> ApiSuccessResponse[AuthTokenResponse]:
    renewed = auth_service.renew(user=session.user, signed_in_at=session.signed_in_at)
    return ApiSuccessResponse(data=renewed)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout() -> Response:
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=ApiSuccessResponse[UserResponse])
def get_me(
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiSuccessResponse[UserResponse]:
    return ApiSuccessResponse(data=UserResponse.model_validate(current_user))
