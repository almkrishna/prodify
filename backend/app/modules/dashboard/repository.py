from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.modules.activities.models import Activity


class DashboardRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_recent_activities(self, *, user_id: int, limit: int = 5) -> list[Activity]:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .order_by(Activity.activity_date.desc(), Activity.start_time.desc(), Activity.id.desc())
            .limit(limit)
        )
        return list(self.db.scalars(statement).all())
