from calendar import day_name
from datetime import date

from app.modules.analytics.periods import Period
from app.modules.analytics.repository import AnalyticsRepository, CategoryTotals, DayTotals
from app.modules.analytics.schemas import AnalyticsSummary, Insight, InsightsResponse
from app.modules.analytics.streak_service import StreakService
from app.modules.goals.schemas import GoalProgressSummary

MIN_NOTABLE_CHANGE = 5  # percent; anything smaller is noise


def _days(count: int) -> str:
    return f"{count} day" if count == 1 else f"{count} days"


def _duration(minutes: int) -> str:
    hours, rest = divmod(minutes, 60)
    if not hours:
        return f"{rest}m"
    return f"{hours}h {rest}m" if rest else f"{hours}h"


def _change(current: int, previous: int) -> float | None:
    """Percentage change, or None when there is nothing to compare with."""
    if previous == 0:
        return None
    return round((current - previous) / previous * 100, 1)


class InsightService:
    """Turns totals into plain sentences. Says nothing where there is no data."""

    def __init__(self, analytics_repository: AnalyticsRepository) -> None:
        self.repository = analytics_repository

    def generate_insights(
        self,
        *,
        user_id: int,
        period: Period,
        previous: Period | None,
        today: date,
        goal_summary: GoalProgressSummary | None,
    ) -> InsightsResponse:
        days = self._day_totals(user_id, period)
        earlier = self._day_totals(user_id, previous) if previous else []
        subjects = self.repository.list_subjects(
            user_id=user_id, start_date=period.start, end_date=period.end
        )
        languages = self.repository.list_languages(
            user_id=user_id, start_date=period.start, end_date=period.end
        )
        summary = self._summarize(
            days=days,
            earlier=earlier,
            subjects=subjects,
            activity_dates=self.repository.list_activity_dates(user_id=user_id),
            today=today,
        )

        insights = [
            *self._trend_insights(days, earlier),
            *self._habit_insights(summary),
            *self._focus_insights(subjects, languages),
        ]
        if goal_summary is not None:
            count = goal_summary.active_goals
            insights.append(
                Insight(
                    type="goal",
                    title="Goal progress",
                    description=(
                        f"Your active goal is {goal_summary.completed:.0f}% complete."
                        if count == 1
                        else f"Your {count} active goals are {goal_summary.completed:.0f}% "
                        "complete on average."
                    ),
                    value=f"{goal_summary.completed:.0f}%",
                )
            )
        return InsightsResponse(items=insights, summary=summary)

    def _day_totals(self, user_id: int, period: Period) -> list[DayTotals]:
        return self.repository.list_day_totals(
            user_id=user_id, start_date=period.start, end_date=period.end
        )

    @staticmethod
    def _summarize(
        *,
        days: list[DayTotals],
        earlier: list[DayTotals],
        subjects: list[CategoryTotals],
        activity_dates: list[date],
        today: date,
    ) -> AnalyticsSummary:
        def total(field: str) -> int:
            return sum(getattr(day, field) for day in days)

        def average_hours(minutes: int, sessions: int) -> float:
            return round(minutes / sessions / 60, 2) if sessions else 0

        current_streak, longest_streak = StreakService.calculate_streaks(
            activity_dates=activity_dates, today=today
        )
        best_weekday = StreakService.best_weekday({day.day: day.total_minutes for day in days})
        return AnalyticsSummary(
            total_minutes=total("total_minutes"),
            study_minutes=total("study_minutes"),
            coding_minutes=total("coding_minutes"),
            sessions=total("sessions"),
            days_active=len(days),
            problems_solved=total("problems_solved"),
            change_percentage=_change(
                total("total_minutes"), sum(day.total_minutes for day in earlier)
            ),
            current_streak=current_streak,
            longest_streak=longest_streak,
            average_study_session_hours=average_hours(
                total("study_minutes"), total("study_sessions")
            ),
            average_coding_session_hours=average_hours(
                total("coding_minutes"), total("coding_sessions")
            ),
            most_productive_day=day_name[best_weekday] if best_weekday is not None else None,
            most_studied_subject=subjects[0].name if subjects else None,
        )

    @staticmethod
    def _trend_insights(days: list[DayTotals], earlier: list[DayTotals]) -> list[Insight]:
        insights = []
        for label, field in (("Study", "study_minutes"), ("Coding", "coding_minutes")):
            now, before = (sum(getattr(d, field) for d in rows) for rows in (days, earlier))
            change = _change(now, before)
            if change is None or abs(change) < MIN_NOTABLE_CHANGE:
                continue
            insights.append(
                Insight(
                    type="trend",
                    title=f"{label} time is {'up' if change > 0 else 'down'}",
                    description=(
                        f"{_duration(now)} against {_duration(before)} in the period before."
                    ),
                    value=f"{change:+.0f}%",
                )
            )
        return insights

    @staticmethod
    def _habit_insights(summary: AnalyticsSummary) -> list[Insight]:
        insights = []
        if summary.current_streak > 1:
            is_record = summary.current_streak == summary.longest_streak
            insights.append(
                Insight(
                    type="streak",
                    title="On a streak",
                    description=(
                        "This is your longest run so far."
                        if is_record
                        else f"Your record is {_days(summary.longest_streak)}."
                    ),
                    value=_days(summary.current_streak),
                )
            )
        # A "best weekday" from a single day says nothing about a habit.
        if summary.most_productive_day and summary.days_active > 1:
            insights.append(
                Insight(
                    type="weekday",
                    title="Best weekday",
                    description=f"You log the most time on {summary.most_productive_day}s.",
                    value=summary.most_productive_day,
                )
            )
        if summary.sessions:
            average = round(summary.total_minutes / summary.sessions)
            insights.append(
                Insight(
                    type="session",
                    title="Typical session",
                    description=(
                        f"Averaged over {summary.sessions} "
                        f"{'session' if summary.sessions == 1 else 'sessions'} in this period."
                    ),
                    value=_duration(average),
                )
            )
        return insights

    @staticmethod
    def _focus_insights(
        subjects: list[CategoryTotals], languages: list[CategoryTotals]
    ) -> list[Insight]:
        insights = []
        for kind, title, noun, items in (
            ("subject", "Top subject", "study time with a subject", subjects),
            ("language", "Top language", "coding time with a language", languages),
        ):
            total = sum(item.minutes for item in items)
            if total:
                share = items[0].minutes / total * 100
                insights.append(
                    Insight(
                        type=kind,
                        title=title,
                        description=f"{share:.0f}% of your {noun}.",
                        value=items[0].name,
                    )
                )
        return insights
