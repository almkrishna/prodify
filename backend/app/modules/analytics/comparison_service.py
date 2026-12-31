from datetime import date

from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import ComparisonAnalyticsResponse


class ComparisonService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def get_comparison(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> ComparisonAnalyticsResponse:
        raw_data = self.repository.get_comparison_analytics(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        items = [
            {
                "activity_date": str(row_date),
                "study_hours": round(study_minutes / 60, 2),
                "coding_hours": round(coding_minutes / 60, 2),
            }
            for row_date, study_minutes, coding_minutes in raw_data
        ]
        return ComparisonAnalyticsResponse(items=items)
