from fastapi import HTTPException, status

from app.modules.activities.models import ActivityType, CodingDetails
from app.modules.coding_details.repository import CodingDetailsRepository
from app.modules.coding_details.schemas import CodingDetailsRequest


class CodingDetailsService:
    def __init__(self, coding_details_repository: CodingDetailsRepository) -> None:
        self.coding_details_repository = coding_details_repository

    def create(
        self,
        *,
        activity_id: int,
        user_id: int,
        payload: CodingDetailsRequest,
    ) -> CodingDetails:
        self._validate_coding_activity(activity_id=activity_id, user_id=user_id)

        existing_details = self.coding_details_repository.get_by_activity_id(activity_id)
        if existing_details is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Coding details already exist for this activity.",
            )

        coding_details = CodingDetails(activity_id=activity_id, **payload.model_dump())
        return self.coding_details_repository.create(coding_details)

    def update(
        self,
        *,
        activity_id: int,
        user_id: int,
        payload: CodingDetailsRequest,
    ) -> CodingDetails:
        self._validate_coding_activity(activity_id=activity_id, user_id=user_id)
        coding_details = self._get_details_or_404(activity_id)

        for field, value in payload.model_dump().items():
            setattr(coding_details, field, value)

        return self.coding_details_repository.update(coding_details)

    def delete(self, *, activity_id: int, user_id: int) -> None:
        self._validate_coding_activity(activity_id=activity_id, user_id=user_id)
        coding_details = self._get_details_or_404(activity_id)
        self.coding_details_repository.delete(coding_details)

    def _validate_coding_activity(self, *, activity_id: int, user_id: int) -> None:
        activity = self.coding_details_repository.get_owned_activity(
            activity_id=activity_id,
            user_id=user_id,
        )
        if activity is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found.")

        if activity.activity_type != ActivityType.CODING:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Coding details can only be attached to Coding activities.",
            )

    def _get_details_or_404(self, activity_id: int) -> CodingDetails:
        coding_details = self.coding_details_repository.get_by_activity_id(activity_id)
        if coding_details is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coding details not found.",
            )

        return coding_details
