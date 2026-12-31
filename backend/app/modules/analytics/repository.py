from dataclasses import dataclass
from datetime import date

from sqlalchemy import case, func, select
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.modules.activities.models import Activity, ActivityType, CodingDetails


@dataclass(frozen=True)
class DayTotals:
    """One day of logged work. Every chart and summary is an aggregation of these."""

    day: date
    total_minutes: int = 0
    study_minutes: int = 0
    coding_minutes: int = 0
    study_sessions: int = 0
    coding_sessions: int = 0
    problems_solved: int = 0
    sessions: int = 0


@dataclass(frozen=True)
class CategoryTotals:
    name: str
    minutes: int
    problems_solved: int


def _sum_for(activity_type: ActivityType, value):  # noqa: ANN001, ANN202
    return func.coalesce(
        func.sum(case((Activity.activity_type == activity_type, value), else_=0)), 0
    )


class AnalyticsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_day_totals(self, *, user_id: int, start_date: date, end_date: date) -> list[DayTotals]:
        """Totals per logged day, oldest first. Days without sessions are absent."""
        statement = (
            select(
                Activity.activity_date,
                func.sum(Activity.duration_minutes),
                _sum_for(ActivityType.STUDY, Activity.duration_minutes),
                _sum_for(ActivityType.CODING, Activity.duration_minutes),
                _sum_for(ActivityType.STUDY, 1),
                _sum_for(ActivityType.CODING, 1),
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
                func.count(Activity.id),
            )
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(*self._in_period(user_id, start_date, end_date))
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return [
            DayTotals(row[0], *(int(value) for value in row[1:]))
            for row in self.db.execute(statement)
        ]

    def list_activity_dates(self, *, user_id: int) -> list[date]:
        statement = (
            select(Activity.activity_date)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return list(self.db.scalars(statement).all())

    def get_first_activity_date(self, *, user_id: int) -> date | None:
        statement = select(func.min(Activity.activity_date)).where(
            Activity.user_id == user_id, Activity.deleted_at.is_(None)
        )
        return self.db.scalar(statement)

    def list_subjects(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[CategoryTotals]:
        return self._totals_by(Activity.subject, ActivityType.STUDY, user_id, start_date, end_date)

    def list_languages(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[CategoryTotals]:
        return self._totals_by(
            CodingDetails.language, ActivityType.CODING, user_id, start_date, end_date
        )

    def _totals_by(
        self,
        column: InstrumentedAttribute[str | None],
        activity_type: ActivityType,
        user_id: int,
        start_date: date,
        end_date: date,
    ) -> list[CategoryTotals]:
        minutes = func.sum(Activity.duration_minutes)
        statement = (
            select(column, minutes, func.coalesce(func.sum(CodingDetails.problems_solved), 0))
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(
                *self._in_period(user_id, start_date, end_date),
                Activity.activity_type == activity_type,
                column.is_not(None),
            )
            .group_by(column)
            .order_by(minutes.desc(), column)
        )
        # "SQL" and "sql" are one subject; keep the spelling with the most time.
        merged: dict[str, CategoryTotals] = {}
        for name, total, problems in self.db.execute(statement):
            known = merged.get(name.lower())
            merged[name.lower()] = CategoryTotals(
                name=known.name if known else name,
                minutes=int(total) + (known.minutes if known else 0),
                problems_solved=int(problems) + (known.problems_solved if known else 0),
            )
        return sorted(merged.values(), key=lambda item: (-item.minutes, item.name.lower()))

    @staticmethod
    def _in_period(user_id: int, start_date: date, end_date: date) -> tuple:
        return (
            Activity.user_id == user_id,
            Activity.deleted_at.is_(None),
            Activity.activity_date >= start_date,
            Activity.activity_date <= end_date,
        )
