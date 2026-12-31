from datetime import timedelta

from app.modules.analytics.periods import Period
from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import HeatmapPoint, HeatmapResponse

# Fixed steps rather than a share of the best day: one marathon must not fade
# every other day, and a colour should mean the same thing next month.
LEVEL_MINUTES = (1, 30, 60, 120)


class HeatmapService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def generate_heatmap(self, *, user_id: int, period: Period) -> HeatmapResponse:
        minutes_by_day = {
            totals.day: totals.total_minutes
            for totals in self.repository.list_day_totals(
                user_id=user_id, start_date=period.start, end_date=period.end
            )
        }
        day_count = (period.end - period.start).days + 1
        days = [period.start + timedelta(days=offset) for offset in range(day_count)]
        return HeatmapResponse(
            items=[
                HeatmapPoint(
                    activity_date=day,
                    total_minutes=minutes_by_day.get(day, 0),
                    level=self.level_for(minutes_by_day.get(day, 0)),
                )
                for day in days
            ]
        )

    @staticmethod
    def level_for(minutes: int) -> int:
        return sum(1 for threshold in LEVEL_MINUTES if minutes >= threshold)
