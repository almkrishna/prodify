from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.auth.models import User
from app.modules.review.repository import ReviewRepository
from app.modules.review.schemas import (
    RecordReviewRequest,
    ReviewPromptsResponse,
    ReviewRecordResponse,
    WeeklyReviewResponse,
)
from app.modules.review.service import ReviewService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/review", tags=["Review"])


def get_review_service(db: Annotated[Session, Depends(database_session)]) -> ReviewService:
    return ReviewService(ReviewRepository(db))


@router.get("/weekly", response_model=ApiSuccessResponse[WeeklyReviewResponse])
def get_weekly_review(
    current_user: Annotated[User, Depends(get_current_user)],
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> ApiSuccessResponse[WeeklyReviewResponse]:
    return ApiSuccessResponse(data=review_service.get_weekly_review(user=current_user))


@router.get("/prompts", response_model=ApiSuccessResponse[ReviewPromptsResponse])
def get_review_prompts(
    current_user: Annotated[User, Depends(get_current_user)],
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> ApiSuccessResponse[ReviewPromptsResponse]:
    return ApiSuccessResponse(data=review_service.get_prompts(user=current_user))


@router.post(
    "/prompts",
    response_model=ApiSuccessResponse[ReviewRecordResponse],
    status_code=status.HTTP_201_CREATED,
)
def record_review(
    payload: RecordReviewRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    review_service: Annotated[ReviewService, Depends(get_review_service)],
) -> ApiSuccessResponse[ReviewRecordResponse]:
    return ApiSuccessResponse(data=review_service.record_review(user=current_user, payload=payload))
