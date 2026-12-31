from datetime import UTC, date, datetime

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.modules.activities.models import Activity, ActivityType


class ActivityRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, activity: Activity) -> Activity:
        self.db.add(activity)
        self.db.commit()
        self.db.refresh(activity)
        return activity

    def get_owned(self, *, activity_id: int, user_id: int) -> Activity | None:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(
                Activity.id == activity_id,
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
            )
        )
        return self.db.scalar(statement)

    def list_owned(
        self,
        *,
        user_id: int,
        page: int,
        limit: int,
        activity_type: ActivityType | None = None,
        subject: str | None = None,
        activity_date: date | None = None,
        search: str | None = None,
    ) -> tuple[list[Activity], int]:
        statement = self._base_list_statement(
            user_id=user_id,
            activity_type=activity_type,
            subject=subject,
            activity_date=activity_date,
            search=search,
        )
        count_statement = select(func.count()).select_from(statement.subquery())
        total = self.db.scalar(count_statement) or 0

        items_statement = (
            statement.order_by(Activity.activity_date.desc(), Activity.start_time.desc())
            .offset((page - 1) * limit)
            .limit(limit)
        )
        items = list(self.db.scalars(items_statement).all())
        return items, total

    def get_by_external_ref(self, *, user_id: int, external_ref: str) -> Activity | None:
        statement = select(Activity).where(
            Activity.user_id == user_id,
            Activity.external_ref == external_ref,
            Activity.deleted_at.is_(None),
        )
        return self.db.scalar(statement)

    def get_latest_of_type(self, *, user_id: int, activity_type: ActivityType) -> Activity | None:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(
                Activity.user_id == user_id,
                Activity.activity_type == activity_type,
                Activity.deleted_at.is_(None),
            )
            .order_by(Activity.activity_date.desc(), Activity.start_time.desc())
            .limit(1)
        )
        return self.db.scalar(statement)

    def update(self, activity: Activity) -> Activity:
        self.db.add(activity)
        self.db.commit()
        self.db.refresh(activity)
        return activity

    def soft_delete(self, activity: Activity) -> None:
        activity.deleted_at = datetime.now(UTC)
        self.db.add(activity)
        self.db.commit()

    def _base_list_statement(
        self,
        *,
        user_id: int,
        activity_type: ActivityType | None,
        subject: str | None,
        activity_date: date | None,
        search: str | None,
    ) -> Select[tuple[Activity]]:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
            )
        )

        if activity_type is not None:
            statement = statement.where(Activity.activity_type == activity_type)

        if subject:
            statement = statement.where(Activity.subject == subject)

        if activity_date is not None:
            statement = statement.where(Activity.activity_date == activity_date)

        if search:
            pattern = f"%{search}%"
            statement = statement.where(
                or_(
                    Activity.activity_name.like(pattern),
                    Activity.subject.like(pattern),
                    Activity.topic.like(pattern),
                    Activity.notes.like(pattern),
                )
            )

        return statement
