"""Goal progress, always computed from logged sessions and never stored."""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, timedelta

from app.modules.goals.models import Goal, GoalStatus, GoalType

RECENT_WINDOW_DAYS = 28


@dataclass(frozen=True)
class DaySubjectTotals:
    """What was logged for one subject on one day; the unit goals are measured in."""

    day: date
    subject: str | None
    minutes: int
    sessions: int
    problems: int


@dataclass(frozen=True)
class GoalProgress:
    value: float
    percentage: float
    status: GoalStatus
    is_overdue: bool
    days_left: int | None
    required_per_week: float | None
    current_per_week: float


class ProgressCalculator:
    @classmethod
    def evaluate(
        cls, *, goal: Goal, totals: Iterable[DaySubjectTotals], today: date
    ) -> GoalProgress:
        counted = [row for row in totals if cls._counts_towards(goal, row)]
        value = cls._measure(goal.goal_type, counted)
        percentage = round(min(value / goal.target_value * 100, 100), 2)
        status = cls._effective_status(goal.status, reached=value >= goal.target_value)

        days_left = (goal.deadline - today).days if goal.deadline else None
        is_active = status == GoalStatus.ACTIVE
        required_per_week = None
        if is_active and days_left is not None and days_left >= 0:
            # Inside the last week the whole remainder is this week's work.
            days_available = max(days_left + 1, 7)
            required_per_week = round((goal.target_value - value) / days_available * 7, 1)

        return GoalProgress(
            value=value,
            percentage=percentage,
            status=status,
            is_overdue=is_active and days_left is not None and days_left < 0,
            days_left=days_left,
            required_per_week=required_per_week,
            current_per_week=cls._recent_pace(goal, counted, today),
        )

    @staticmethod
    def _counts_towards(goal: Goal, row: DaySubjectTotals) -> bool:
        if goal.start_date is not None and row.day < goal.start_date:
            return False
        return goal.subject is None or (row.subject or "").lower() == goal.subject.lower()

    @staticmethod
    def _measure(goal_type: GoalType, rows: Iterable[DaySubjectTotals]) -> float:
        if goal_type == GoalType.HOURS:
            return round(sum(row.minutes for row in rows) / 60, 2)
        if goal_type == GoalType.PROBLEMS:
            return float(sum(row.problems for row in rows))
        return float(sum(row.sessions for row in rows))

    @staticmethod
    def _effective_status(stored: GoalStatus, *, reached: bool) -> GoalStatus:
        if stored == GoalStatus.ACTIVE and reached:
            return GoalStatus.COMPLETED
        return stored

    @classmethod
    def _recent_pace(cls, goal: Goal, rows: list[DaySubjectTotals], today: date) -> float:
        """Average per week over the last four weeks, or since the goal began if shorter."""
        since = today - timedelta(days=RECENT_WINDOW_DAYS - 1)
        if goal.start_date is not None:
            since = max(since, goal.start_date)
        weeks = max((today - since).days + 1, 7) / 7
        return round(cls._measure(goal.goal_type, [r for r in rows if r.day >= since]) / weeks, 1)
