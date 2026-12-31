from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.activities.models import Activity, CodingDetails


class CodingDetailsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_owned_activity(self, *, activity_id: int, user_id: int) -> Activity | None:
        statement = select(Activity).where(
            Activity.id == activity_id,
            Activity.user_id == user_id,
            Activity.deleted_at.is_(None),
        )
        return self.db.scalar(statement)

    def get_by_activity_id(self, activity_id: int) -> CodingDetails | None:
        statement = select(CodingDetails).where(CodingDetails.activity_id == activity_id)
        return self.db.scalar(statement)

    def create(self, coding_details: CodingDetails) -> CodingDetails:
        self.db.add(coding_details)
        self.db.commit()
        self.db.refresh(coding_details)
        return coding_details

    def update(self, coding_details: CodingDetails) -> CodingDetails:
        self.db.add(coding_details)
        self.db.commit()
        self.db.refresh(coding_details)
        return coding_details

    def delete(self, coding_details: CodingDetails) -> None:
        self.db.delete(coding_details)
        self.db.commit()
