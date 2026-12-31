from datetime import date, datetime

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.modules.activities.models import Activity, ActivityReview


class ReviewRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_activities_between(
        self, *, user_id: int, start_date: date, end_date: date
    ) -> list[Activity]:
        statement = (
            select(Activity)
            .options(selectinload(Activity.coding_details))
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
                Activity.activity_date >= start_date,
                Activity.activity_date <= end_date,
            )
            .order_by(Activity.activity_date.asc(), Activity.start_time.asc())
        )
        return list(self.db.scalars(statement).all())

    def list_activity_dates(self, *, user_id: int) -> list[date]:
        statement = (
            select(Activity.activity_date)
            .where(Activity.user_id == user_id, Activity.deleted_at.is_(None))
            .group_by(Activity.activity_date)
            .order_by(Activity.activity_date)
        )
        return list(self.db.scalars(statement).all())

    def list_takeaway_activities(
        self, *, user_id: int, learned_since: date, reviewed_since: datetime
    ) -> list[Activity]:
        """Sessions with a takeaway that may still have a recall check coming."""
        statement = (
            select(Activity)
            .options(selectinload(Activity.reviews))
            .where(
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
                Activity.takeaway.is_not(None),
                or_(
                    Activity.activity_date >= learned_since,
                    # A forgotten takeaway restarts its schedule however old it is.
                    Activity.reviews.any(ActivityReview.reviewed_at >= reviewed_since),
                ),
            )
        )
        return list(self.db.scalars(statement).all())

    def get_owned_activity(self, *, activity_id: int, user_id: int) -> Activity | None:
        statement = (
            select(Activity)
            .options(selectinload(Activity.reviews))
            .where(
                Activity.id == activity_id,
                Activity.user_id == user_id,
                Activity.deleted_at.is_(None),
            )
        )
        return self.db.scalar(statement)

    def create_review(self, review: ActivityReview) -> ActivityReview:
        self.db.add(review)
        self.db.commit()
        self.db.refresh(review)
        return review
