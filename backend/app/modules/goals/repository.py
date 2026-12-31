from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.modules.activities.models import Activity, CodingDetails
from app.modules.goals.models import Goal, GoalStatus


class GoalRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, goal: Goal) -> Goal:
        self.db.add(goal)
        self.db.commit()
        self.db.refresh(goal)
        return goal

    def get_owned(self, *, goal_id: int, user_id: int) -> Goal | None:
        statement = select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id)
        return self.db.scalar(statement)

    def list_owned(self, *, user_id: int, status: GoalStatus | None = None) -> list[Goal]:
        statement = self._base_list_statement(user_id=user_id, status=status)
        statement = statement.order_by(
            Goal.status.asc(),
            Goal.deadline.is_(None),
            Goal.deadline.asc(),
        )
        return list(self.db.scalars(statement).all())

    def update(self, goal: Goal) -> Goal:
        self.db.add(goal)
        self.db.commit()
        self.db.refresh(goal)
        return goal

    def delete(self, goal: Goal) -> None:
        self.db.delete(goal)
        self.db.commit()

    def get_activity_totals(self, *, user_id: int) -> tuple[int, int, int]:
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

    def _base_list_statement(
        self,
        *,
        user_id: int,
        status: GoalStatus | None,
    ) -> Select[tuple[Goal]]:
        statement = select(Goal).where(Goal.user_id == user_id)

        if status is not None:
            statement = statement.where(Goal.status == status)

        return statement
