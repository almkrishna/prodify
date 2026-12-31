import re
from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.modules.activities.models import ActivityType
from app.shared.validation import multi_line, not_in_future, not_null, single_line, wall_clock

V1_ACTIVITY_TYPES = {ActivityType.STUDY, ActivityType.CODING}
EXTERNAL_REF_PATTERN = re.compile(r"^[a-z]+:[A-Za-z0-9._/@:-]{1,200}$")


def session_minutes(start_time: time, end_time: time) -> int:
    """Whole minutes between two times on one day; rejects anything under a minute."""
    start = start_time.hour * 3600 + start_time.minute * 60 + start_time.second
    end = end_time.hour * 3600 + end_time.minute * 60 + end_time.second
    if end <= start:
        raise ValueError("End time must be after the start time.")
    if end - start < 60:
        raise ValueError("A session must last at least one minute.")
    return (end - start) // 60


def _supported_type(value: ActivityType | None) -> ActivityType | None:
    if value is not None and value not in V1_ACTIVITY_TYPES:
        raise ValueError("Version 1 supports Study and Coding activities only.")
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

    _type = field_validator("activity_type")(_supported_type)
    _single_line = field_validator("activity_name", "subject", "topic", "takeaway", mode="before")(
        single_line
    )
    _multi_line = field_validator("notes", mode="before")(multi_line)
    _wall_clock = field_validator("start_time", "end_time")(wall_clock)
    _past = field_validator("activity_date")(not_in_future)

    @field_validator("external_ref")
    @classmethod
    def validate_external_ref(cls, value: str | None) -> str | None:
        if value is not None and not EXTERNAL_REF_PATTERN.match(value):
            raise ValueError("External reference must look like 'source:identifier'.")

        return value

    @model_validator(mode="after")
    def validate_time_range(self) -> "ActivityBase":
        session_minutes(self.start_time, self.end_time)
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

    _type = field_validator("activity_type")(_supported_type)
    _single_line = field_validator("activity_name", "subject", "topic", "takeaway", mode="before")(
        single_line
    )
    _multi_line = field_validator("notes", mode="before")(multi_line)
    _wall_clock = field_validator("start_time", "end_time")(wall_clock)
    _past = field_validator("activity_date")(not_in_future)
    _required = field_validator(
        "activity_type", "activity_name", "activity_date", "start_time", "end_time"
    )(not_null)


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


class ActivityVocabulary(BaseModel):
    """Values the user has typed before, most used first, for autocomplete."""

    subjects: list[str]
    languages: list[str]
    platforms: list[str]
