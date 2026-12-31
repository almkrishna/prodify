from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.analytics.repository import AnalyticsRepository
from app.modules.auth.models import User
from app.modules.dashboard.repository import DashboardRepository
from app.modules.dashboard.schemas import DashboardResponse
from app.modules.dashboard.service import DashboardService
from app.modules.goals.repository import GoalRepository
from app.modules.goals.service import GoalService
from app.modules.review.repository import ReviewRepository
from app.modules.review.service import ReviewService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def get_dashboard_service(db: Annotated[Session, Depends(database_session)]) -> DashboardService:
    return DashboardService(
        dashboard_repository=DashboardRepository(db),
        analytics_repository=AnalyticsRepository(db),
        review_service=ReviewService(ReviewRepository(db)),
        goal_service=GoalService(GoalRepository(db)),
    )


@router.get("", response_model=ApiSuccessResponse[DashboardResponse])
def get_dashboard(
    current_user: Annotated[User, Depends(get_current_user)],
    dashboard_service: Annotated[DashboardService, Depends(get_dashboard_service)],
) -> ApiSuccessResponse[DashboardResponse]:
    return ApiSuccessResponse(data=dashboard_service.get_dashboard(user=current_user))
