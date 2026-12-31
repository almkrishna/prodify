import csv
import io
from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.auth.models import User
from app.modules.settings.repository import SettingsRepository
from app.modules.settings.schemas import (
    DeleteAccountRequest,
    ExportActivity,
    ExportDataResponse,
    ExportGoal,
    PasswordChangeRequest,
    PasswordChangeResponse,
    PreferencesUpdateRequest,
    ProfileUpdateRequest,
    SettingsUserResponse,
)
from app.shared.dates import is_valid_timezone

CSV_COLUMNS = [
    "id",
    "activity_date",
    "start_time",
    "end_time",
    "duration_minutes",
    "activity_type",
    "activity_name",
    "subject",
    "topic",
    "difficulty",
    "focus_rating",
    "takeaway",
    "notes",
    "source",
    "language",
    "platform",
    "project_name",
    "problem_name",
    "problems_solved",
    "repository_url",
]


def _csv_safe(value: object) -> object:
    """Neutralise spreadsheet formula injection for text cells."""
    if isinstance(value, str) and value[:1] in {"=", "+", "-", "@", "\t", "\r"}:
        return f"'{value}"
    return value


class SettingsService:
    def __init__(self, settings_repository: SettingsRepository) -> None:
        self.repository = settings_repository

    def update_profile(self, *, user: User, payload: ProfileUpdateRequest) -> SettingsUserResponse:
        normalized_email = payload.email.lower()
        email_taken = HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
        existing_user = self.repository.get_by_email(normalized_email)
        if existing_user is not None and existing_user.id != user.id:
            raise email_taken

        user.name = payload.name
        user.email = normalized_email
        try:
            updated_user = self.repository.update_user(user)
        except IntegrityError as exc:
            self.repository.db.rollback()
            raise email_taken from exc
        return SettingsUserResponse.model_validate(updated_user)

    def change_password(
        self, *, user: User, payload: PasswordChangeRequest
    ) -> PasswordChangeResponse:
        if not verify_password(payload.current_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )

        user.password_hash = hash_password(payload.new_password)
        updated_user = self.repository.update_user(user)
        # Every previously issued token is now invalid; hand back a fresh one.
        return PasswordChangeResponse(
            access_token=create_access_token(
                subject=str(updated_user.id), password_hash=updated_user.password_hash
            ),
            expires_in=get_settings().access_token_expire_minutes * 60,
        )

    def update_preferences(
        self, *, user: User, payload: PreferencesUpdateRequest
    ) -> SettingsUserResponse:
        self._validate_timezone(payload.timezone)
        user.theme_preference = payload.theme_preference
        user.timezone = payload.timezone
        user.weekly_target_days = payload.weekly_target_days
        user.github_username = payload.github_username
        updated_user = self.repository.update_user(user)
        return SettingsUserResponse.model_validate(updated_user)

    def export_data(self, *, user: User) -> ExportDataResponse:
        activities = self.repository.list_export_activities(user_id=user.id)
        goals = self.repository.list_export_goals(user_id=user.id)

        return ExportDataResponse(
            exported_at=datetime.now(UTC),
            user=SettingsUserResponse.model_validate(user),
            activities=[ExportActivity.model_validate(activity) for activity in activities],
            goals=[ExportGoal.model_validate(goal) for goal in goals],
        )

    def export_activities_csv(self, *, user: User) -> str:
        activities = self.repository.list_export_activities(user_id=user.id)
        buffer = io.StringIO()
        writer = csv.DictWriter(buffer, fieldnames=CSV_COLUMNS, lineterminator="\n")
        writer.writeheader()
        for activity in activities:
            details = activity.coding_details
            writer.writerow(
                {
                    "id": activity.id,
                    "activity_date": activity.activity_date.isoformat(),
                    "start_time": activity.start_time.strftime("%H:%M"),
                    "end_time": activity.end_time.strftime("%H:%M"),
                    "duration_minutes": activity.duration_minutes,
                    "activity_type": activity.activity_type.value,
                    "activity_name": _csv_safe(activity.activity_name),
                    "subject": _csv_safe(activity.subject),
                    "topic": _csv_safe(activity.topic),
                    "difficulty": activity.difficulty,
                    "focus_rating": activity.focus_rating,
                    "takeaway": _csv_safe(activity.takeaway),
                    "notes": _csv_safe(activity.notes),
                    "source": activity.source,
                    "language": _csv_safe(details.language) if details else None,
                    "platform": _csv_safe(details.platform) if details else None,
                    "project_name": _csv_safe(details.project_name) if details else None,
                    "problem_name": _csv_safe(details.problem_name) if details else None,
                    "problems_solved": details.problems_solved if details else None,
                    "repository_url": _csv_safe(details.repository_url) if details else None,
                }
            )
        return buffer.getvalue()

    def delete_account(self, *, user: User, payload: DeleteAccountRequest) -> None:
        if not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password is incorrect.",
            )

        self.repository.delete_user(user)

    @staticmethod
    def _validate_timezone(timezone: str) -> None:
        if not is_valid_timezone(timezone):
            raise HTTPException(
                status_code=422,
                detail="Enter a valid IANA timezone, such as UTC or Asia/Kolkata.",
            )
