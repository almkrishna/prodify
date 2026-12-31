from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.analytics.schemas import (
    CodingAnalyticsResponse,
    ComparisonAnalyticsResponse,
    HeatmapResponse,
    InsightsResponse,
    LanguageDistributionResponse,
    StudyAnalyticsResponse,
    SubjectDistributionResponse,
)
from app.modules.analytics.service import AnalyticsService
from app.modules.auth.models import User
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def get_analytics_service(
    db: Annotated[Session, Depends(database_session)],
) -> AnalyticsService:
    from app.modules.analytics.repository import AnalyticsRepository

    return AnalyticsService(AnalyticsRepository(db))


@router.get("/study", response_model=ApiSuccessResponse[StudyAnalyticsResponse])
def get_study_analytics(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[StudyAnalyticsResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_study_analytics(user_id=current_user.id, range_param=range_param)
    )


@router.get("/coding", response_model=ApiSuccessResponse[CodingAnalyticsResponse])
def get_coding_analytics(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[CodingAnalyticsResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_coding_analytics(
            user_id=current_user.id, range_param=range_param
        )
    )


@router.get("/comparison", response_model=ApiSuccessResponse[ComparisonAnalyticsResponse])
def get_comparison(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[ComparisonAnalyticsResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_comparison(user_id=current_user.id, range_param=range_param)
    )


@router.get("/subjects", response_model=ApiSuccessResponse[SubjectDistributionResponse])
def get_subject_distribution(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[SubjectDistributionResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_subject_distribution(
            user_id=current_user.id, range_param=range_param
        )
    )


@router.get("/languages", response_model=ApiSuccessResponse[LanguageDistributionResponse])
def get_language_distribution(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[LanguageDistributionResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_language_distribution(
            user_id=current_user.id, range_param=range_param
        )
    )


@router.get("/heatmap", response_model=ApiSuccessResponse[HeatmapResponse])
def get_heatmap(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="year", alias="range"),
) -> ApiSuccessResponse[HeatmapResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_heatmap(user_id=current_user.id, range_param=range_param)
    )


@router.get("/insights", response_model=ApiSuccessResponse[InsightsResponse])
def get_insights(
    current_user: Annotated[User, Depends(get_current_user)],
    analytics_service: Annotated[AnalyticsService, Depends(get_analytics_service)],
    range_param: str = Query(default="7d", alias="range"),
) -> ApiSuccessResponse[InsightsResponse]:
    return ApiSuccessResponse(
        data=analytics_service.get_insights(user_id=current_user.id, range_param=range_param)
    )
