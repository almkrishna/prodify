from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.core.security import validate_password_strength
from app.modules.activities.models import ActivityType
from app.modules.goals.models import GoalStatus, GoalType
from app.shared.validation import GITHUB_USERNAME_PATTERN

ThemePreference = Literal["dark", "system"]


class ProfileUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(max_length=255)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = " ".join(value.split())
        if len(normalized) < 2:
            raise ValueError("Name must contain at least 2 characters.")
        return normalized


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def validate_passwords(self) -> "PasswordChangeRequest":
        if self.current_password == self.new_password:
            raise ValueError("New password must be different from your current password.")
        return self


class PasswordChangeResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int


class PreferencesUpdateRequest(BaseModel):
    theme_preference: ThemePreference = "dark"
    timezone: str = Field(min_length=1, max_length=64)
    weekly_target_days: int = Field(default=5, ge=1, le=7)
    github_username: str | None = Field(default=None, max_length=39)

    @field_validator("timezone")
    @classmethod
    def normalize_timezone(cls, value: str) -> str:
        return value.strip()

    @field_validator("github_username", mode="before")
    @classmethod
    def normalize_github_username(cls, value: object) -> object:
        if isinstance(value, str):
            normalized = value.strip().lstrip("@")
            if not normalized:
                return None
            if not GITHUB_USERNAME_PATTERN.match(normalized):
                raise ValueError("Enter a valid GitHub username.")
            return normalized
        return value


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=72)
    confirmation: str = Field(max_length=16)

    @field_validator("confirmation")
    @classmethod
    def validate_confirmation(cls, value: str) -> str:
        if value.strip() != "DELETE":
            raise ValueError('Type "DELETE" to confirm account deletion.')
        return value.strip()


class SettingsUserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    theme_preference: str
    timezone: str
    weekly_target_days: int
    github_username: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExportCodingDetails(BaseModel):
    language: str | None
    platform: str | None
    project_name: str | None
    problem_name: str | None
    problems_solved: int
    repository_url: str | None

    model_config = ConfigDict(from_attributes=True)


class ExportRecallReview(BaseModel):
    stage_days: int
    recall_rating: int
    reviewed_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExportActivity(BaseModel):
    id: int
    activity_type: ActivityType
    activity_name: str
    subject: str | None
    topic: str | None
    notes: str | None
    takeaway: str | None
    activity_date: date
    start_time: time
    end_time: time
    duration_minutes: int
    difficulty: int | None
    focus_rating: int | None
    source: str
    coding_details: ExportCodingDetails | None
    reviews: list[ExportRecallReview]
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExportGoal(BaseModel):
    id: int
    title: str
    description: str | None
    goal_type: GoalType
    target_value: int
    subject: str | None
    start_date: date | None
    deadline: date | None
    status: GoalStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ExportDataResponse(BaseModel):
    exported_at: datetime
    user: SettingsUserResponse
    activities: list[ExportActivity]
    goals: list[ExportGoal]
