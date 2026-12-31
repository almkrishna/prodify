from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.modules.activities.models import Activity
from app.modules.auth.models import User
from app.modules.goals.models import Goal


class SettingsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_email(self, email: str) -> User | None:
        statement = select(User).where(User.email == email.lower())
        return self.db.scalar(statement)

    def update_user(self, user: User) -> User:
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def list_export_activities(self, *, user_id: int) -> list[Activity]:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details), selectinload(Activity.reviews))
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .order_by(Activity.activity_date.asc(), Activity.start_time.asc())
        )
        return list(self.db.scalars(statement).all())

    def list_export_goals(self, *, user_id: int) -> list[Goal]:
        statement = select(Goal).where(Goal.user_id == user_id).order_by(Goal.created_at.asc())
        return list(self.db.scalars(statement).all())

    def delete_user(self, user: User) -> None:
        self.db.delete(user)
        self.db.commit()
