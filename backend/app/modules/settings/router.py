from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.auth.models import User
from app.modules.settings.repository import SettingsRepository
from app.modules.settings.schemas import (
    DeleteAccountRequest,
    ExportDataResponse,
    PasswordChangeRequest,
    PasswordChangeResponse,
    PreferencesUpdateRequest,
    ProfileUpdateRequest,
    SettingsUserResponse,
)
from app.modules.settings.service import SettingsService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/settings", tags=["Settings"])


def get_settings_service(
    db: Annotated[Session, Depends(database_session)],
) -> SettingsService:
    return SettingsService(SettingsRepository(db))


@router.get("/profile", response_model=ApiSuccessResponse[SettingsUserResponse])
def get_profile(
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApiSuccessResponse[SettingsUserResponse]:
    return ApiSuccessResponse(data=SettingsUserResponse.model_validate(current_user))


@router.put("/profile", response_model=ApiSuccessResponse[SettingsUserResponse])
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> ApiSuccessResponse[SettingsUserResponse]:
    return ApiSuccessResponse(
        data=settings_service.update_profile(user=current_user, payload=payload)
    )


@router.put("/password", response_model=ApiSuccessResponse[PasswordChangeResponse])
def change_password(
    payload: PasswordChangeRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> ApiSuccessResponse[PasswordChangeResponse]:
    return ApiSuccessResponse(
        data=settings_service.change_password(user=current_user, payload=payload)
    )


@router.put("/preferences", response_model=ApiSuccessResponse[SettingsUserResponse])
def update_preferences(
    payload: PreferencesUpdateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> ApiSuccessResponse[SettingsUserResponse]:
    return ApiSuccessResponse(
        data=settings_service.update_preferences(user=current_user, payload=payload)
    )


@router.get("/export", response_model=ApiSuccessResponse[ExportDataResponse])
def export_data(
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> ApiSuccessResponse[ExportDataResponse]:
    return ApiSuccessResponse(data=settings_service.export_data(user=current_user))


@router.get("/export.csv")
def export_activities_csv(
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> Response:
    content = settings_service.export_activities_csv(user=current_user)
    filename = f"prodify-activities-{datetime.now(UTC):%Y%m%d}.csv"
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    payload: DeleteAccountRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    settings_service: Annotated[SettingsService, Depends(get_settings_service)],
) -> Response:
    settings_service.delete_account(user=current_user, payload=payload)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
