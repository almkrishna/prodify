from datetime import date, timedelta

from app.modules.activities.schemas import ActivityResponse
from app.modules.analytics.streak_service import StreakService
from app.modules.auth.models import User
from app.modules.dashboard.repository import DashboardRepository
from app.modules.dashboard.schemas import (
    ConsistencySummary,
    DashboardResponse,
    GoalProgressSummary,
    MiniChartPoint,
    StreakSummary,
    TodaySummary,
)
from app.modules.review.repository import ReviewRepository
from app.modules.review.service import ReviewService
from app.shared.consistency import calculate_weekly_consistency
from app.shared.dates import today_in_timezone
from app.shared.progress import ProgressCalculator


class DashboardService:
    def __init__(
        self,
        dashboard_repository: DashboardRepository,
        review_repository: ReviewRepository | None = None,
    ) -> None:
        self.dashboard_repository = dashboard_repository
        self.review_repository = review_repository

    def get_dashboard(self, *, user: User) -> DashboardResponse:
        today = today_in_timezone(user.timezone)
        user_id = user.id
        study_minutes, coding_minutes, problems_solved, sessions = (
            self.dashboard_repository.get_today_summary(user_id=user_id, today=today)
        )
        activity_dates = self.dashboard_repository.get_activity_dates(user_id=user_id)
        current_streak, longest_streak = StreakService.calculate_streaks(
            activity_dates=activity_dates, today=today
        )
        consistency = calculate_weekly_consistency(
            activity_dates=activity_dates,
            today=today,
            target_days=user.weekly_target_days,
        )
        recent_activities = self.dashboard_repository.get_recent_activities(user_id=user_id)
        chart_rows = dict(
            (row_date, (study, coding))
            for row_date, study, coding in self.dashboard_repository.get_mini_chart(
                user_id=user_id, end_date=today
            )
        )
        goal_progress = self._get_goal_progress_summary(user_id=user_id)
        due_reviews = 0
        if self.review_repository is not None:
            due_reviews = len(
                ReviewService(self.review_repository).list_due_prompts(user=user, today=today)
            )

        return DashboardResponse(
            today=TodaySummary(
                study_hours=self._minutes_to_hours(study_minutes),
                coding_hours=self._minutes_to_hours(coding_minutes),
                total_learning_hours=self._minutes_to_hours(study_minutes + coding_minutes),
                problems_solved=problems_solved,
                sessions=sessions,
            ),
            streak=StreakSummary(current=current_streak, longest=longest_streak),
            consistency=ConsistencySummary(
                week_start=consistency.week_start,
                week_end=consistency.week_end,
                target_days=consistency.target_days,
                days_active=consistency.days_active,
                days_remaining=consistency.days_remaining,
                status=consistency.status,
                weeks_streak=consistency.weeks_streak,
                active_weekdays=consistency.active_weekdays,
            ),
            goal_progress=goal_progress,
            recent_activities=[
                ActivityResponse.model_validate(activity) for activity in recent_activities
            ],
            mini_chart=[
                MiniChartPoint(
                    activity_date=day,
                    study_hours=self._minutes_to_hours(chart_rows.get(day, (0, 0))[0]),
                    coding_hours=self._minutes_to_hours(chart_rows.get(day, (0, 0))[1]),
                )
                for day in self._last_days(today, 7)
            ],
            due_reviews=due_reviews,
            has_activity_data=len(activity_dates) > 0,
        )

    def _get_goal_progress_summary(self, *, user_id: int) -> GoalProgressSummary | None:
        active_goals = self.dashboard_repository.get_active_goals(user_id=user_id)
        if not active_goals:
            return None

        total_minutes, total_problems, total_sessions = (
            self.dashboard_repository.get_goal_progress_totals(user_id=user_id)
        )
        completion = ProgressCalculator.calculate_average_completion(
            goals=active_goals,
            total_minutes=total_minutes,
            total_problems=total_problems,
            total_sessions=total_sessions,
        )

        return GoalProgressSummary(completed=completion or 0, active_goals=len(active_goals))

    @staticmethod
    def _minutes_to_hours(minutes: int) -> float:
        return round(minutes / 60, 2)

    @staticmethod
    def _last_days(end: date, count: int) -> list[date]:
        return [end - timedelta(days=offset) for offset in range(count - 1, -1, -1)]
