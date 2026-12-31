from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.activities.models import ActivityType
from app.modules.activities.repository import ActivityRepository
from app.modules.activities.schemas import (
    ActivityCreateRequest,
    ActivityDefaults,
    ActivityListResponse,
    ActivityResponse,
    ActivityUpdateRequest,
    ActivityVocabulary,
)
from app.modules.activities.service import ActivityService
from app.modules.auth.models import User
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/activities", tags=["Activities"])


def get_activity_service(db: Annotated[Session, Depends(database_session)]) -> ActivityService:
    return ActivityService(ActivityRepository(db))


@router.post(
    "",
    response_model=ApiSuccessResponse[ActivityResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_activity(
    payload: ActivityCreateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> ApiSuccessResponse[ActivityResponse]:
    activity = activity_service.create(user_id=current_user.id, payload=payload)
    return ApiSuccessResponse(data=ActivityResponse.model_validate(activity))


@router.get("", response_model=ApiSuccessResponse[ActivityListResponse])
def list_activities(
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
    page: Annotated[int, Query(ge=1)] = 1,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    activity_type: Annotated[ActivityType | None, Query(alias="type")] = None,
    subject: Annotated[str | None, Query(max_length=100)] = None,
    activity_date: Annotated[date | None, Query(alias="date")] = None,
    search: Annotated[str | None, Query(max_length=100)] = None,
) -> ApiSuccessResponse[ActivityListResponse]:
    activities = activity_service.list_activities(
        user_id=current_user.id,
        page=page,
        limit=limit,
        activity_type=activity_type,
        subject=subject,
        activity_date=activity_date,
        search=search.strip() if search else None,
    )
    return ApiSuccessResponse(data=activities)


@router.get("/defaults", response_model=ApiSuccessResponse[list[ActivityDefaults]])
def get_activity_defaults(
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> ApiSuccessResponse[list[ActivityDefaults]]:
    return ApiSuccessResponse(data=activity_service.get_defaults(user_id=current_user.id))


@router.get("/vocabulary", response_model=ApiSuccessResponse[ActivityVocabulary])
def get_activity_vocabulary(
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> ApiSuccessResponse[ActivityVocabulary]:
    return ApiSuccessResponse(data=activity_service.get_vocabulary(user_id=current_user.id))


@router.put("/{activity_id}", response_model=ApiSuccessResponse[ActivityResponse])
def update_activity(
    activity_id: int,
    payload: ActivityUpdateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> ApiSuccessResponse[ActivityResponse]:
    activity = activity_service.update(
        activity_id=activity_id,
        user_id=current_user.id,
        payload=payload,
    )
    return ApiSuccessResponse(data=ActivityResponse.model_validate(activity))


@router.delete("/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_activity(
    activity_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> Response:
    activity_service.delete(activity_id=activity_id, user_id=current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{activity_id}/restore", response_model=ApiSuccessResponse[ActivityResponse])
def restore_activity(
    activity_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    activity_service: Annotated[ActivityService, Depends(get_activity_service)],
) -> ApiSuccessResponse[ActivityResponse]:
    """Undo a delete."""
    activity = activity_service.restore(activity_id=activity_id, user_id=current_user.id)
    return ApiSuccessResponse(data=ActivityResponse.model_validate(activity))
