from datetime import date
from math import ceil

from fastapi import HTTPException, status

from app.modules.activities.models import Activity, ActivityType
from app.modules.activities.repository import ActivityRepository
from app.modules.activities.schemas import (
    ActivityCreateRequest,
    ActivityDefaults,
    ActivityListResponse,
    ActivityResponse,
    ActivityUpdateRequest,
    ActivityVocabulary,
    session_minutes,
)

VOCABULARY_LIMIT = 50


class ActivityService:
    def __init__(self, activity_repository: ActivityRepository) -> None:
        self.activity_repository = activity_repository

    def create(self, *, user_id: int, payload: ActivityCreateRequest) -> Activity:
        self._reject_logged_import(user_id=user_id, external_ref=payload.external_ref)

        activity = Activity(
            user_id=user_id,
            activity_type=payload.activity_type,
            activity_name=payload.activity_name,
            subject=payload.subject,
            topic=payload.topic,
            notes=payload.notes,
            takeaway=payload.takeaway,
            activity_date=payload.activity_date,
            start_time=payload.start_time,
            end_time=payload.end_time,
            duration_minutes=session_minutes(payload.start_time, payload.end_time),
            difficulty=payload.difficulty,
            focus_rating=payload.focus_rating,
            source=payload.external_ref.split(":", 1)[0] if payload.external_ref else "manual",
            external_ref=payload.external_ref,
        )
        return self.activity_repository.create(activity)

    def list_activities(
        self,
        *,
        user_id: int,
        page: int,
        limit: int,
        activity_type: ActivityType | None,
        subject: str | None,
        activity_date: date | None,
        search: str | None,
    ) -> ActivityListResponse:
        items, total = self.activity_repository.list_owned(
            user_id=user_id,
            page=page,
            limit=limit,
            activity_type=activity_type,
            subject=subject,
            activity_date=activity_date,
            search=search,
        )
        total_pages = ceil(total / limit) if total else 0

        return ActivityListResponse(
            items=[ActivityResponse.model_validate(item) for item in items],
            page=page,
            limit=limit,
            total=total,
            total_pages=total_pages,
        )

    def get_defaults(self, *, user_id: int) -> list[ActivityDefaults]:
        defaults: list[ActivityDefaults] = []
        for activity_type in (ActivityType.STUDY, ActivityType.CODING):
            latest = self.activity_repository.get_latest_of_type(
                user_id=user_id, activity_type=activity_type
            )
            if latest is None:
                continue
            details = latest.coding_details
            defaults.append(
                ActivityDefaults(
                    activity_type=activity_type,
                    activity_name=latest.activity_name,
                    subject=latest.subject,
                    topic=latest.topic,
                    language=details.language if details else None,
                    platform=details.platform if details else None,
                )
            )
        return defaults

    def update(
        self,
        *,
        activity_id: int,
        user_id: int,
        payload: ActivityUpdateRequest,
    ) -> Activity:
        activity = self._get_owned_or_404(activity_id=activity_id, user_id=user_id)
        update_data = payload.model_dump(exclude_unset=True)

        for field, value in update_data.items():
            setattr(activity, field, value)

        try:
            activity.duration_minutes = session_minutes(activity.start_time, activity.end_time)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

        # Coding details belong to coding sessions; kept on a study session they would
        # still count towards problems solved, with no way left to remove them.
        if activity.activity_type != ActivityType.CODING:
            activity.coding_details = None

        return self.activity_repository.update(activity)

    def delete(self, *, activity_id: int, user_id: int) -> None:
        activity = self._get_owned_or_404(activity_id=activity_id, user_id=user_id)
        self.activity_repository.soft_delete(activity)

    def restore(self, *, activity_id: int, user_id: int) -> Activity:
        activity = self.activity_repository.get_deleted(activity_id=activity_id, user_id=user_id)
        if activity is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found.")
        self._reject_logged_import(user_id=user_id, external_ref=activity.external_ref)
        return self.activity_repository.restore(activity)

    def get_vocabulary(self, *, user_id: int) -> ActivityVocabulary:
        repository = self.activity_repository
        return ActivityVocabulary(
            subjects=repository.list_subjects(user_id=user_id, limit=VOCABULARY_LIMIT),
            languages=repository.list_languages(user_id=user_id, limit=VOCABULARY_LIMIT),
            platforms=repository.list_platforms(user_id=user_id, limit=VOCABULARY_LIMIT),
        )

    def _reject_logged_import(self, *, user_id: int, external_ref: str | None) -> None:
        if external_ref and self.activity_repository.get_by_external_ref(
            user_id=user_id, external_ref=external_ref
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This imported session has already been logged.",
            )

    def _get_owned_or_404(self, *, activity_id: int, user_id: int) -> Activity:
        activity = self.activity_repository.get_owned(activity_id=activity_id, user_id=user_id)
        if activity is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found.")

        return activity
