from collections import defaultdict
from collections.abc import Callable

from app.modules.analytics.periods import Period
from app.modules.analytics.repository import AnalyticsRepository, CategoryTotals, DayTotals
from app.modules.analytics.schemas import (
    CodingAnalyticsPoint,
    CodingAnalyticsResponse,
    ComparisonAnalyticsPoint,
    ComparisonAnalyticsResponse,
    LanguageDistributionItem,
    LanguageDistributionResponse,
    StudyAnalyticsPoint,
    StudyAnalyticsResponse,
    SubjectDistributionItem,
    SubjectDistributionResponse,
)


def _hours(minutes: int) -> float:
    return round(minutes / 60, 2)


class ChartService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def get_study_trend(self, *, user_id: int, period: Period) -> StudyAnalyticsResponse:
        points = self._bucketed(user_id, period, lambda day: day.study_minutes > 0)
        return StudyAnalyticsResponse(
            **self._axis(period),
            items=[
                StudyAnalyticsPoint(
                    activity_date=point.day,
                    study_hours=_hours(point.study_minutes),
                    total_minutes=point.study_minutes,
                )
                for point in points
            ],
        )

    def get_coding_trend(self, *, user_id: int, period: Period) -> CodingAnalyticsResponse:
        points = self._bucketed(user_id, period, lambda day: day.coding_minutes > 0)
        return CodingAnalyticsResponse(
            **self._axis(period),
            items=[
                CodingAnalyticsPoint(
                    activity_date=point.day,
                    coding_hours=_hours(point.coding_minutes),
                    problems_solved=point.problems_solved,
                )
                for point in points
            ],
        )

    def get_comparison(self, *, user_id: int, period: Period) -> ComparisonAnalyticsResponse:
        points = self._bucketed(user_id, period, lambda day: day.total_minutes > 0)
        return ComparisonAnalyticsResponse(
            **self._axis(period),
            items=[
                ComparisonAnalyticsPoint(
                    activity_date=point.day,
                    study_minutes=point.study_minutes,
                    coding_minutes=point.coding_minutes,
                    study_hours=_hours(point.study_minutes),
                    coding_hours=_hours(point.coding_minutes),
                    problems_solved=point.problems_solved,
                )
                for point in points
            ],
        )

    def get_subject_distribution(
        self, *, user_id: int, period: Period
    ) -> SubjectDistributionResponse:
        subjects = self.repository.list_subjects(
            user_id=user_id, start_date=period.start, end_date=period.end
        )
        return SubjectDistributionResponse(
            items=[
                SubjectDistributionItem(
                    subject=subject.name, total_minutes=subject.minutes, percentage=percentage
                )
                for subject, percentage in self._with_share(subjects)
            ]
        )

    def get_language_distribution(
        self, *, user_id: int, period: Period
    ) -> LanguageDistributionResponse:
        languages = self.repository.list_languages(
            user_id=user_id, start_date=period.start, end_date=period.end
        )
        return LanguageDistributionResponse(
            items=[
                LanguageDistributionItem(
                    language=language.name,
                    total_minutes=language.minutes,
                    problems_solved=language.problems_solved,
                    percentage=percentage,
                )
                for language, percentage in self._with_share(languages)
            ]
        )

    def _bucketed(
        self, user_id: int, period: Period, has_data: Callable[[DayTotals], bool]
    ) -> list[DayTotals]:
        """Totals per bucket with quiet buckets as zeros; empty when nothing was logged."""
        days = self.repository.list_day_totals(
            user_id=user_id, start_date=period.start, end_date=period.end
        )
        if not any(has_data(day) for day in days):
            return []

        grouped: defaultdict[object, list[DayTotals]] = defaultdict(list)
        for day in days:
            grouped[period.bucket_of(day.day)].append(day)
        return [
            DayTotals(
                day=bucket,
                total_minutes=sum(day.total_minutes for day in grouped[bucket]),
                study_minutes=sum(day.study_minutes for day in grouped[bucket]),
                coding_minutes=sum(day.coding_minutes for day in grouped[bucket]),
                problems_solved=sum(day.problems_solved for day in grouped[bucket]),
            )
            for bucket in period.buckets()
        ]

    @staticmethod
    def _axis(period: Period) -> dict:
        return {
            "granularity": period.granularity,
            "start_date": period.start,
            "end_date": period.end,
        }

    @staticmethod
    def _with_share(items: list[CategoryTotals]) -> list[tuple[CategoryTotals, float]]:
        total = sum(item.minutes for item in items)
        return [(item, round(item.minutes / total * 100, 2) if total else 0) for item in items]
