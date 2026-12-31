from datetime import date

from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import (
    CodingAnalyticsResponse,
    LanguageDistributionResponse,
    StudyAnalyticsResponse,
    SubjectDistributionResponse,
)


class ChartService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def get_study_trend(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> StudyAnalyticsResponse:
        raw_data = self.repository.get_study_analytics(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        items = [
            {
                "activity_date": str(row_date),
                "study_hours": round(minutes / 60, 2),
                "total_minutes": minutes,
            }
            for row_date, minutes in raw_data
        ]
        return StudyAnalyticsResponse(items=items)

    def get_coding_trend(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> CodingAnalyticsResponse:
        raw_data = self.repository.get_coding_analytics(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        items = [
            {
                "activity_date": str(row_date),
                "coding_hours": round(minutes / 60, 2),
                "problems_solved": problems,
            }
            for row_date, minutes, problems in raw_data
        ]
        return CodingAnalyticsResponse(items=items)

    def get_subject_distribution(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> SubjectDistributionResponse:
        raw_data = self.repository.get_subject_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        total_minutes = sum(minutes for _, minutes in raw_data)
        items = [
            {
                "subject": subject,
                "total_minutes": minutes,
                "percentage": round(minutes / total_minutes * 100, 2) if total_minutes > 0 else 0,
            }
            for subject, minutes in raw_data
            if subject is not None
        ]
        return SubjectDistributionResponse(items=items)

    def get_language_distribution(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> LanguageDistributionResponse:
        raw_data = self.repository.get_language_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        total_minutes = sum(minutes for _, minutes, _ in raw_data)
        items = [
            {
                "language": language,
                "total_minutes": minutes,
                "problems_solved": problems,
                "percentage": round(minutes / total_minutes * 100, 2) if total_minutes > 0 else 0,
            }
            for language, minutes, problems in raw_data
            if language is not None
        ]
        return LanguageDistributionResponse(items=items)
