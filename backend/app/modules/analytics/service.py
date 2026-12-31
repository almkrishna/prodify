from datetime import date

from app.modules.analytics.chart_service import ChartService
from app.modules.analytics.heatmap_service import HeatmapService
from app.modules.analytics.insight_service import InsightService
from app.modules.analytics.periods import AnalyticsRange, Period, previous_period, resolve_period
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
from app.modules.auth.models import User
from app.modules.goals.service import GoalService
from app.shared.dates import today_in_timezone


class AnalyticsService:
    def __init__(
        self, analytics_repository: AnalyticsRepository, goal_service: GoalService
    ) -> None:
        self.repository = analytics_repository
        self.goal_service = goal_service
        self.chart_service = ChartService(analytics_repository)
        self.heatmap_service = HeatmapService(analytics_repository)
        self.insight_service = InsightService(analytics_repository)

    def get_study_analytics(
        self, *, user: User, range_name: AnalyticsRange
    ) -> StudyAnalyticsResponse:
        return self.chart_service.get_study_trend(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_coding_analytics(
        self, *, user: User, range_name: AnalyticsRange
    ) -> CodingAnalyticsResponse:
        return self.chart_service.get_coding_trend(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_comparison(
        self, *, user: User, range_name: AnalyticsRange
    ) -> ComparisonAnalyticsResponse:
        return self.chart_service.get_comparison(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_subject_distribution(
        self, *, user: User, range_name: AnalyticsRange
    ) -> SubjectDistributionResponse:
        return self.chart_service.get_subject_distribution(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_language_distribution(
        self, *, user: User, range_name: AnalyticsRange
    ) -> LanguageDistributionResponse:
        return self.chart_service.get_language_distribution(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_heatmap(self, *, user: User, range_name: AnalyticsRange) -> HeatmapResponse:
        return self.heatmap_service.generate_heatmap(
            user_id=user.id, period=self._period(user, range_name)
        )

    def get_insights(self, *, user: User, range_name: AnalyticsRange) -> InsightsResponse:
        today = self._today(user)
        period = self._period(user, range_name)
        return self.insight_service.generate_insights(
            user_id=user.id,
            period=period,
            previous=previous_period(range_name, period),
            today=today,
            goal_summary=self.goal_service.summarize_active(user=user),
        )

    @staticmethod
    def _today(user: User) -> date:
        return today_in_timezone(user.timezone)

    def _period(self, user: User, range_name: AnalyticsRange) -> Period:
        first_day = None
        if range_name == "all":
            first_day = self.repository.get_first_activity_date(user_id=user.id)
        return resolve_period(range_name, today=self._today(user), first_day=first_day)
