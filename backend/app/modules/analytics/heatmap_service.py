from datetime import date

from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import HeatmapPoint, HeatmapResponse


class HeatmapService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def generate_heatmap(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> HeatmapResponse:
        raw_data = self.repository.get_heatmap_data(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

        max_minutes = max((minutes for _, minutes in raw_data), default=0)
        minutes_by_date = dict(raw_data)
        items = [
            HeatmapPoint(
                activity_date=row_date,
                total_minutes=minutes,
                level=self._calculate_level(minutes, max_minutes),
            )
            for row_date, minutes in self._iter_heatmap_days(
                start_date=start_date, end_date=end_date, minutes_by_date=minutes_by_date
            )
        ]
        return HeatmapResponse(items=items)

    @staticmethod
    def _iter_heatmap_days(
        *, start_date: date, end_date: date, minutes_by_date: dict[date, int]
    ) -> list[tuple[date, int]]:
        total_days = (end_date - start_date).days + 1
        return [
            (
                start_date.fromordinal(start_date.toordinal() + offset),
                minutes_by_date.get(start_date.fromordinal(start_date.toordinal() + offset), 0),
            )
            for offset in range(total_days)
        ]

    @staticmethod
    def _calculate_level(minutes: int, max_minutes: int) -> int:
        if max_minutes == 0:
            return 0
        ratio = minutes / max_minutes
        if ratio == 0:
            return 0
        if ratio < 0.25:
            return 1
        if ratio < 0.5:
            return 2
        if ratio < 0.75:
            return 3
        return 4
