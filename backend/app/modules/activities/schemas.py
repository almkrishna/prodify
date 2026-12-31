import re
from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.modules.activities.models import ActivityType

V1_ACTIVITY_TYPES = {ActivityType.STUDY, ActivityType.CODING}
EXTERNAL_REF_PATTERN = re.compile(r"^[a-z]+:[A-Za-z0-9._/@:-]{1,200}$")


def _normalize_text(value: object) -> object:
    if isinstance(value, str):
        normalized = " ".join(value.split())
        return normalized or None

    return value


class CodingDetailsResponse(BaseModel):
    id: int
    activity_id: int
    language: str | None
    platform: str | None
    project_name: str | None
    problem_name: str | None
    problems_solved: int
    repository_url: str | None

    model_config = ConfigDict(from_attributes=True)


class ActivityBase(BaseModel):
    activity_type: ActivityType
    activity_name: str = Field(min_length=2, max_length=255)
    subject: str | None = Field(default=None, max_length=100)
    topic: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=5000)
    takeaway: str | None = Field(default=None, max_length=500)
    activity_date: date
    start_time: time
    end_time: time
    difficulty: int | None = Field(default=None, ge=1, le=5)
    focus_rating: int | None = Field(default=None, ge=1, le=5)
    external_ref: str | None = Field(default=None, max_length=255)

    @field_validator("activity_type")
    @classmethod
    def validate_v1_activity_type(cls, value: ActivityType) -> ActivityType:
        if value not in V1_ACTIVITY_TYPES:
            raise ValueError("Version 1 supports Study and Coding activities only.")

        return value

    @field_validator("activity_name", "subject", "topic", "notes", "takeaway", mode="before")
    @classmethod
    def normalize_optional_text(cls, value: object) -> object:
        return _normalize_text(value)

    @field_validator("external_ref")
    @classmethod
    def validate_external_ref(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not EXTERNAL_REF_PATTERN.match(value):
            raise ValueError("External reference must look like 'source:identifier'.")

        return value

    @field_validator("activity_date")
    @classmethod
    def validate_not_far_future(cls, value: date) -> date:
        if (value - date.today()).days > 1:
            raise ValueError("Activity date cannot be in the future.")

        return value

    @model_validator(mode="after")
    def validate_time_range(self) -> "ActivityBase":
        if self.end_time <= self.start_time:
            raise ValueError("End time must be greater than start time.")

        return self


class ActivityCreateRequest(ActivityBase):
    pass


class ActivityUpdateRequest(BaseModel):
    activity_type: ActivityType | None = None
    activity_name: str | None = Field(default=None, min_length=2, max_length=255)
    subject: str | None = Field(default=None, max_length=100)
    topic: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=5000)
    takeaway: str | None = Field(default=None, max_length=500)
    activity_date: date | None = None
    start_time: time | None = None
    end_time: time | None = None
    difficulty: int | None = Field(default=None, ge=1, le=5)
    focus_rating: int | None = Field(default=None, ge=1, le=5)

    @field_validator("activity_type")
    @classmethod
    def validate_v1_activity_type(cls, value: ActivityType | None) -> ActivityType | None:
        if value is not None and value not in V1_ACTIVITY_TYPES:
            raise ValueError("Version 1 supports Study and Coding activities only.")

        return value

    @field_validator("activity_name", "subject", "topic", "notes", "takeaway", mode="before")
    @classmethod
    def normalize_optional_text(cls, value: object) -> object:
        return _normalize_text(value)


class ActivityResponse(BaseModel):
    id: int
    user_id: int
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
    external_ref: str | None
    coding_details: CodingDetailsResponse | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ActivityListResponse(BaseModel):
    items: list[ActivityResponse]
    page: int
    limit: int
    total: int
    total_pages: int


class ActivityDefaults(BaseModel):
    """Last-used values per activity type so the quick-log form can prefill."""

    activity_type: ActivityType
    activity_name: str
    subject: str | None
    topic: str | None
    language: str | None = None
    platform: str | None = None
