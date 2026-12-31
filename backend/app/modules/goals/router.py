from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.auth.models import User
from app.modules.goals.models import GoalStatus
from app.modules.goals.repository import GoalRepository
from app.modules.goals.schemas import (
    GoalCreateRequest,
    GoalListResponse,
    GoalResponse,
    GoalUpdateRequest,
)
from app.modules.goals.service import GoalService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/goals", tags=["Goals"])


def get_goal_service(db: Annotated[Session, Depends(database_session)]) -> GoalService:
    return GoalService(GoalRepository(db))


@router.post(
    "",
    response_model=ApiSuccessResponse[GoalResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_goal(
    payload: GoalCreateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    goal_service: Annotated[GoalService, Depends(get_goal_service)],
) -> ApiSuccessResponse[GoalResponse]:
    return ApiSuccessResponse(data=goal_service.create(user_id=current_user.id, payload=payload))


@router.get("", response_model=ApiSuccessResponse[GoalListResponse])
def list_goals(
    current_user: Annotated[User, Depends(get_current_user)],
    goal_service: Annotated[GoalService, Depends(get_goal_service)],
    status_filter: Annotated[GoalStatus | None, Query(alias="status")] = None,
) -> ApiSuccessResponse[GoalListResponse]:
    return ApiSuccessResponse(
        data=goal_service.list_goals(user_id=current_user.id, status_filter=status_filter)
    )


@router.put("/{goal_id}", response_model=ApiSuccessResponse[GoalResponse])
def update_goal(
    goal_id: int,
    payload: GoalUpdateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    goal_service: Annotated[GoalService, Depends(get_goal_service)],
) -> ApiSuccessResponse[GoalResponse]:
    return ApiSuccessResponse(
        data=goal_service.update(goal_id=goal_id, user_id=current_user.id, payload=payload)
    )


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(
    goal_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    goal_service: Annotated[GoalService, Depends(get_goal_service)],
) -> Response:
    goal_service.delete(goal_id=goal_id, user_id=current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
