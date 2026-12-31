from datetime import date, timedelta

from app.modules.analytics.repository import AnalyticsRepository
from app.modules.analytics.schemas import AnalyticsSummary, Insight, InsightsResponse
from app.modules.analytics.streak_service import StreakService
from app.shared.progress import ProgressCalculator


class InsightService:
    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def generate_insights(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> InsightsResponse:
        current_stats = self.repository.get_activity_stats(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        activity_dates = self.repository.get_activity_dates(user_id=user_id)
        heatmap_data = self.repository.get_heatmap_data(
            user_id=user_id, start_date=start_date, end_date=end_date
        )
        date_minutes = dict(heatmap_data)
        current_streak, longest_streak = StreakService.calculate_streaks(
            activity_dates=activity_dates,
            today=end_date,
        )
        productive_day = StreakService.get_most_productive_day(
            activity_dates=[row_date for row_date, _ in heatmap_data],
            date_minutes=date_minutes,
        )
        subject_data = self.repository.get_subject_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

        summary = AnalyticsSummary(
            current_streak=current_streak,
            longest_streak=longest_streak,
            average_study_session_hours=self._average_hours(current_stats[0], current_stats[2]),
            average_coding_session_hours=self._average_hours(current_stats[1], current_stats[3]),
            most_productive_day=productive_day.strftime("%A") if productive_day else None,
            most_studied_subject=subject_data[0][0] if subject_data else None,
        )

        insights: list[Insight] = []
        insights.extend(self._trend_insights(user_id, start_date, end_date, current_stats))
        insights.extend(self._streak_insights(summary))
        insights.extend(self._session_insights(summary))
        insights.extend(self._subject_insights(subject_data))
        insights.extend(self._language_insights(user_id, start_date, end_date))
        insights.extend(self._goal_insights(user_id=user_id))

        return InsightsResponse(items=insights, summary=summary)

    def _trend_insights(
        self,
        user_id: int,
        start_date: date,
        end_date: date,
        current_stats: tuple[int, int, int, int],
    ) -> list[Insight]:
        period_days = (end_date - start_date).days + 1
        prev_start = start_date - timedelta(days=period_days)
        prev_end = start_date - timedelta(days=1)

        prev_stats = self.repository.get_activity_stats(
            user_id=user_id, start_date=prev_start, end_date=prev_end
        )

        insights = []
        study_change = self._calc_change(current_stats[0], prev_stats[0])
        if study_change != 0:
            direction = "increased" if study_change > 0 else "decreased"
            insights.append(
                Insight(
                    type="trend",
                    title="Study Trend",
                    description=f"Study hours {direction} by {abs(study_change)}% "
                    f"compared to previous period.",
                    value=f"{study_change:+.1f}%",
                )
            )

        coding_change = self._calc_change(current_stats[1], prev_stats[1])
        if coding_change != 0:
            direction = "increased" if coding_change > 0 else "decreased"
            insights.append(
                Insight(
                    type="trend",
                    title="Coding Trend",
                    description=f"Coding hours {direction} by {abs(coding_change)}% "
                    f"compared to previous period.",
                    value=f"{coding_change:+.1f}%",
                )
            )

        return insights

    @staticmethod
    def _streak_insights(summary: AnalyticsSummary) -> list[Insight]:
        return [
            Insight(
                type="streak",
                title="Current Streak",
                description=f"Current streak is {summary.current_streak} days.",
                value=f"{summary.current_streak}d",
            ),
            Insight(
                type="streak",
                title="Longest Streak",
                description=f"Longest streak is {summary.longest_streak} days.",
                value=f"{summary.longest_streak}d",
            ),
            Insight(
                type="weekday",
                title="Most Productive Weekday",
                description=(
                    f"Most productive weekday is {summary.most_productive_day}."
                    if summary.most_productive_day
                    else "No productive weekday available yet."
                ),
                value=summary.most_productive_day,
            ),
        ]

    @staticmethod
    def _session_insights(summary: AnalyticsSummary) -> list[Insight]:
        return [
            Insight(
                type="session",
                title="Average Study Session",
                description=(
                    f"Average study session is {summary.average_study_session_hours} hours."
                ),
                value=f"{summary.average_study_session_hours}h",
            ),
            Insight(
                type="session",
                title="Average Coding Session",
                description=(
                    f"Average coding session is {summary.average_coding_session_hours} hours."
                ),
                value=f"{summary.average_coding_session_hours}h",
            ),
        ]

    @staticmethod
    def _subject_insights(subject_data: list[tuple[str, int]]) -> list[Insight]:
        if subject_data:
            top_subject = subject_data[0][0]
            total = sum(m for _, m in subject_data)
            percentage = (subject_data[0][1] / total * 100) if total > 0 else 0
            return [
                Insight(
                    type="subject",
                    title="Most Studied Subject",
                    description=f"{top_subject} accounts for {percentage:.1f}% of study time.",
                    value=top_subject,
                )
            ]

        return [
            Insight(
                type="subject",
                title="No Study Data",
                description="No study sessions logged yet.",
                value=None,
            )
        ]

    def _language_insights(self, user_id: int, start_date: date, end_date: date) -> list[Insight]:
        language_data = self.repository.get_language_distribution(
            user_id=user_id, start_date=start_date, end_date=end_date
        )

        if language_data:
            top_language = language_data[0][0]
            return [
                Insight(
                    type="language",
                    title="Most Used Language",
                    description=f"{top_language} is your primary coding language.",
                    value=top_language,
                )
            ]

        return [
            Insight(
                type="language",
                title="No Coding Data",
                description="No coding sessions logged yet.",
                value=None,
            )
        ]

    def _goal_insights(self, *, user_id: int) -> list[Insight]:
        active_goals = self.repository.get_active_goals(user_id=user_id)
        if not active_goals:
            return [
                Insight(
                    type="goal",
                    title="Goal Completion",
                    description="No active goals to summarize.",
                    value=None,
                )
            ]

        total_minutes, total_problems, total_sessions = self.repository.get_goal_progress_totals(
            user_id=user_id
        )
        completion = ProgressCalculator.calculate_average_completion(
            goals=active_goals,
            total_minutes=total_minutes,
            total_problems=total_problems,
            total_sessions=total_sessions,
        )
        completion_value = completion or 0

        return [
            Insight(
                type="goal",
                title="Goal Completion",
                description=f"Active goals are {completion_value:.1f}% complete on average.",
                value=f"{completion_value:.1f}%",
            )
        ]

    @staticmethod
    def _calc_change(current: int, previous: int) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return round((current - previous) / previous * 100, 1)

    @staticmethod
    def _average_hours(total_minutes: int, session_count: int) -> float:
        if session_count == 0:
            return 0
        return round((total_minutes / session_count) / 60, 2)
