from app.modules.analytics.chart_service import ChartService
from app.modules.analytics.comparison_service import ComparisonService
from app.modules.analytics.heatmap_service import HeatmapService
from app.modules.analytics.insight_service import InsightService
from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import (
    CodingAnalyticsResponse,
    ComparisonAnalyticsResponse,
    HeatmapResponse,
    InsightsResponse,
    LanguageDistributionResponse,
    StudyAnalyticsResponse,
    SubjectDistributionResponse,
)


class AnalyticsService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository
        self.chart_service = ChartService(analytics_repository)
        self.comparison_service = ComparisonService(analytics_repository)
        self.heatmap_service = HeatmapService(analytics_repository)
        self.insight_service = InsightService(analytics_repository)

    def get_study_analytics(
        self, *, user_id: int, range_param: str | None
    ) -> StudyAnalyticsResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.chart_service.get_study_trend(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_coding_analytics(
        self, *, user_id: int, range_param: str | None
    ) -> CodingAnalyticsResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.chart_service.get_coding_trend(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_comparison(
        self, *, user_id: int, range_param: str | None
    ) -> ComparisonAnalyticsResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.comparison_service.get_comparison(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_subject_distribution(
        self, *, user_id: int, range_param: str | None
    ) -> SubjectDistributionResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.chart_service.get_subject_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_language_distribution(
        self, *, user_id: int, range_param: str | None
    ) -> LanguageDistributionResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.chart_service.get_language_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_heatmap(self, *, user_id: int, range_param: str | None) -> HeatmapResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.heatmap_service.generate_heatmap(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

    def get_insights(self, *, user_id: int, range_param: str | None) -> InsightsResponse:
        start_date, end_date = self.repository.get_date_range(range_param=range_param)
        return self.insight_service.generate_insights(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
