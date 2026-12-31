from datetime import date, timedelta

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.modules.activities.models import Activity, ActivityType, CodingDetails
from app.modules.goals.models import Goal, GoalStatus


class AnalyticsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_date_range(self, *, range_param: str | None = None) -> tuple[date, date]:
        today = date.today()
        if range_param == "7d":
            start_date = today - timedelta(days=6)
        elif range_param == "30d":
            start_date = today - timedelta(days=29)
        elif range_param == "90d":
            start_date = today - timedelta(days=89)
        elif range_param == "year":
            start_date = date(today.year, 1, 1)
        elif range_param == "all":
            start_date = date(2020, 1, 1)
        else:
            start_date = today - timedelta(days=6)

        return start_date, today

    def get_study_analytics(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[date, int]]:
        statement = (
            select(
                Activity.activity_date,
                func.coalesce(func.sum(Activity.duration_minutes), 0),
            )
            .where(
                Activity.user_id == user_id,
                Activity.activity_type == ActivityType.STUDY,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return [(row[0], int(row[1])) for row in self.db.execute(statement).all()]

    def get_coding_analytics(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[date, int, int]]:
        statement = (
            select(
                Activity.activity_date,
                func.coalesce(func.sum(Activity.duration_minutes), 0),
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
            )
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(
                Activity.user_id == user_id,
                Activity.activity_type == ActivityType.CODING,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return [(row[0], int(row[1]), int(row[2])) for row in self.db.execute(statement).all()]

    def get_comparison_analytics(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[date, int, int]]:
        statement = (
            select(
                Activity.activity_date,
                func.coalesce(
                    func.sum(
                        case(
                            (
                                Activity.activity_type == ActivityType.STUDY,
                                Activity.duration_minutes,
                            ),
                            else_=0,
                        )
                    ),
                    0,
                ),
                func.coalesce(
                    func.sum(
                        case(
                            (
                                Activity.activity_type == ActivityType.CODING,
                                Activity.duration_minutes,
                            ),
                            else_=0,
                        )
                    ),
                    0,
                ),
            )
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
                Activity.activity_type.in_([ActivityType.STUDY, ActivityType.CODING]),
            )
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return [(row[0], int(row[1]), int(row[2])) for row in self.db.execute(statement).all()]

    def get_subject_distribution(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[str, int]]:
        statement = (
            select(
                Activity.subject,
                func.coalesce(func.sum(Activity.duration_minutes), 0),
            )
            .where(
                Activity.user_id == user_id,
                Activity.activity_type == ActivityType.STUDY,
                Activity.subject.is_not(None),
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(Activity.subject)
            .order_by(func.sum(Activity.duration_minutes).desc())
        )
        return [(row[0], int(row[1])) for row in self.db.execute(statement).all()]

    def get_language_distribution(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[str, int, int]]:
        statement = (
            select(
                CodingDetails.language,
                func.coalesce(func.sum(Activity.duration_minutes), 0),
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
            )
            .select_from(Activity)
            .join(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(
                Activity.user_id == user_id,
                Activity.activity_type == ActivityType.CODING,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(CodingDetails.language)
            .order_by(func.sum(Activity.duration_minutes).desc())
        )
        return [(row[0], int(row[1]), int(row[2])) for row in self.db.execute(statement).all()]

    def get_heatmap_data(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[tuple[date, int]]:
        statement = (
            select(
                Activity.activity_date,
                func.coalesce(func.sum(Activity.duration_minutes), 0),
            )
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(Activity.activity_date)
        )
        return [(row[0], int(row[1])) for row in self.db.execute(statement).all()]

    def get_activity_dates(self, *, user_id: int) -> list[date]:
        statement = (
            select(Activity.activity_date)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return list(self.db.scalars(statement).all())

    def get_activity_stats(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> tuple[int, int, int, int]:
        statement = select(
            func.coalesce(
                func.sum(
                    case(
                        (
                            Activity.activity_type == ActivityType.STUDY,
                            Activity.duration_minutes,
                        ),
                        else_=0,
                    )
                ),
                0,
            ),
            func.coalesce(
                func.sum(
                    case(
                        (
                            Activity.activity_type == ActivityType.CODING,
                            Activity.duration_minutes,
                        ),
                        else_=0,
                    )
                ),
                0,
            ),
            func.coalesce(
                func.sum(case((Activity.activity_type == ActivityType.STUDY, 1), else_=0)),
                0,
            ),
            func.coalesce(
                func.sum(case((Activity.activity_type == ActivityType.CODING, 1), else_=0)),
                0,
            ),
        ).where(
            Activity.user_id == user_id,
            Activity.deleted_at.is_(None),
            Activity.activity_date >= start_date,
            Activity.activity_date <= end_date,
        )
        study_minutes, coding_minutes, study_count, coding_count = self.db.execute(statement).one()

        return int(study_minutes), int(coding_minutes), int(study_count), int(coding_count)

    def get_active_goals(self, *, user_id: int) -> list[Goal]:
        statement = select(Goal).where(Goal.user_id == user_id, Goal.status == GoalStatus.ACTIVE)
        return list(self.db.scalars(statement).all())

    def get_goal_progress_totals(self, *, user_id: int) -> tuple[int, int, int]:
        statement = (
            select(
                func.coalesce(func.sum(Activity.duration_minutes), 0),
                func.count(Activity.id),
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
            )
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
        )
        total_minutes, total_sessions, total_problems = self.db.execute(statement).one()

        return int(total_minutes), int(total_problems), int(total_sessions)
