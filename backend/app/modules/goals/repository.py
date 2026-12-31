from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.activities.models import Activity, CodingDetails
from app.modules.goals.models import Goal
from app.shared.progress import DaySubjectTotals


class GoalRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, goal: Goal) -> Goal:
        return self.update(goal)

    def get_owned(self, *, goal_id: int, user_id: int) -> Goal | None:
        statement = select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id)
        return self.db.scalar(statement)

    def list_owned(self, *, user_id: int) -> list[Goal]:
        statement = (
            select(Goal)
            .where(Goal.user_id == user_id)
            .order_by(Goal.deadline.is_(None), Goal.deadline.asc(), Goal.id.desc())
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

    def list_day_subject_totals(self, *, user_id: int) -> list[DaySubjectTotals]:
        """Everything goal progress needs, in one query however many goals there are."""
        subject = func.lower(Activity.subject)
        statement = (
            select(
                Activity.activity_date,
                subject,
                func.sum(Activity.duration_minutes),
                func.count(Activity.id),
                func.coalesce(func.sum(CodingDetails.problems_solved), 0),
            )
            .select_from(Activity)
            .outerjoin(CodingDetails, CodingDetails.activity_id == Activity.id)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .group_by(Activity.activity_date, subject)
        )
        return [
            DaySubjectTotals(day, name, int(minutes), int(sessions), int(problems))
            for day, name, minutes, sessions, problems in self.db.execute(statement)
        ]
