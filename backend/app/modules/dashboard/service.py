from dataclasses import asdict
from datetime import timedelta

from app.modules.activities.schemas import ActivityResponse
from app.modules.analytics.repository import AnalyticsRepository, DayTotals
from app.modules.analytics.streak_service import StreakService
from app.modules.auth.models import User
from app.modules.dashboard.repository import DashboardRepository
from app.modules.dashboard.schemas import (
    ConsistencySummary,
    DashboardResponse,
    MiniChartPoint,
    StreakSummary,
    TodaySummary,
)
from app.modules.goals.service import GoalService
from app.modules.review.service import ReviewService
from app.shared.consistency import calculate_weekly_consistency
from app.shared.dates import today_in_timezone

CHART_DAYS = 7


def _hours(minutes: int) -> float:
    return round(minutes / 60, 2)


class DashboardService:
    def __init__(
        self,
        *,
        dashboard_repository: DashboardRepository,
        analytics_repository: AnalyticsRepository,
        review_service: ReviewService,
        goal_service: GoalService,
    ) -> None:
        self.dashboard_repository = dashboard_repository
        self.analytics_repository = analytics_repository
        self.review_service = review_service
        self.goal_service = goal_service

    def get_dashboard(self, *, user: User) -> DashboardResponse:
        today = today_in_timezone(user.timezone)
        activity_dates = self.analytics_repository.list_activity_dates(user_id=user.id)
        current_streak, longest_streak = StreakService.calculate_streaks(
            activity_dates=activity_dates, today=today
        )
        consistency = calculate_weekly_consistency(
            activity_dates=activity_dates, today=today, target_days=user.weekly_target_days
        )

        chart_start = today - timedelta(days=CHART_DAYS - 1)
        logged = {
            totals.day: totals
            for totals in self.analytics_repository.list_day_totals(
                user_id=user.id, start_date=chart_start, end_date=today
            )
        }
        week = [
            logged.get(day, DayTotals(day))
            for day in (chart_start + timedelta(days=offset) for offset in range(CHART_DAYS))
        ]
        today_totals = week[-1]
        recent_activities = self.dashboard_repository.get_recent_activities(user_id=user.id)

        return DashboardResponse(
            local_date=today,
            today=TodaySummary(
                study_hours=_hours(today_totals.study_minutes),
                coding_hours=_hours(today_totals.coding_minutes),
                total_learning_hours=_hours(today_totals.total_minutes),
                problems_solved=today_totals.problems_solved,
                sessions=today_totals.sessions,
            ),
            streak=StreakSummary(current=current_streak, longest=longest_streak),
            consistency=ConsistencySummary(**asdict(consistency)),
            goal_progress=self.goal_service.summarize_active(user=user),
            recent_activities=[
                ActivityResponse.model_validate(activity) for activity in recent_activities
            ],
            mini_chart=[
                MiniChartPoint(
                    activity_date=totals.day,
                    study_hours=_hours(totals.study_minutes),
                    coding_hours=_hours(totals.coding_minutes),
                )
                for totals in week
            ],
            due_reviews=len(self.review_service.list_due_prompts(user=user, today=today)),
            has_activity_data=bool(activity_dates),
        )
