from datetime import date, timedelta

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from app.modules.activities.models import Activity, ActivityType, CodingDetails
from app.modules.goals.models import Goal, GoalStatus


class DashboardRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_today_summary(self, *, user_id: int, today: date) -> tuple[int, int, int, int]:
        statement = (
            select(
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
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
                func.count(Activity.id),
            )
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(
                Activity.user_id == user_id,
                Activity.activity_date == today,
                Activity.deleted_at.is_(None),
            )
        )
        study_minutes, coding_minutes, problems_solved, sessions = self.db.execute(statement).one()
        return int(study_minutes), int(coding_minutes), int(problems_solved), int(sessions)

    def get_activity_dates(self, *, user_id: int) -> list[date]:
        statement = (
            select(Activity.activity_date)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return list(self.db.scalars(statement).all())

    def get_recent_activities(self, *, user_id: int, limit: int = 5) -> list[Activity]:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .order_by(Activity.activity_date.desc(), Activity.start_time.desc())
            .limit(limit)
        )
        return list(self.db.scalars(statement).all())

    def get_mini_chart(
        self,
        *,
        user_id: int,
        end_date: date,
        days: int = 7,
    ) -> list[tuple[date, int, int]]:
        start_date = end_date - timedelta(days=days - 1)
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
                ).label("study_minutes"),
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
                ).label("coding_minutes"),
            )
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return [(row[0], int(row[1]), int(row[2])) for row in self.db.execute(statement).all()]

    def get_active_goals(self, *, user_id: int) -> list[Goal]:
        statement = select(Goal).where(Goal.user_id == user_id, Goal.status == GoalStatus.ACTIVE)
        return list(self.db.scalars(statement).all())

    def get_goal_progress_totals(self, *, user_id: int) -> tuple[int, int, int]:
        activity_statement = select(
            func.coalesce(func.sum(Activity.duration_minutes), 0),
            func.count(Activity.id),
        ).where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
        total_minutes, total_sessions = self.db.execute(activity_statement).one()

        problems_statement = (
            select(func.coalesce(func.sum(CodingDetails.problems_solved), 0))
            .select_from(Activity)
            .join(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
        )
        total_problems = self.db.scalar(problems_statement) or 0

        return int(total_minutes), int(total_problems), int(total_sessions)
