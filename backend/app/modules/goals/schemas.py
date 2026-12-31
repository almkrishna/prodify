from datetime import date, datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.modules.goals.models import GoalStatus, GoalType
from app.shared.validation import multi_line, not_null, single_line

START_AFTER_DEADLINE = "The start date must be on or before the deadline."


class GoalCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    goal_type: GoalType
    target_value: int = Field(gt=0, le=100000)
    subject: str | None = Field(default=None, max_length=100)
    start_date: date | None = None
    deadline: date | None = None
    status: GoalStatus = GoalStatus.ACTIVE

    _single_line = field_validator("title", "subject", mode="before")(single_line)
    _multi_line = field_validator("description", mode="before")(multi_line)

    @model_validator(mode="after")
    def validate_dates(self) -> "GoalCreateRequest":
        if self.start_date and self.deadline and self.start_date > self.deadline:
            raise ValueError(START_AFTER_DEADLINE)
        return self


class GoalUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    goal_type: GoalType | None = None
    target_value: int | None = Field(default=None, gt=0, le=100000)
    subject: str | None = Field(default=None, max_length=100)
    start_date: date | None = None
    deadline: date | None = None
    status: GoalStatus | None = None

    _single_line = field_validator("title", "subject", mode="before")(single_line)
    _multi_line = field_validator("description", mode="before")(multi_line)
    _required = field_validator("title", "goal_type", "target_value", "status")(not_null)


class GoalResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: str | None
    goal_type: GoalType
    target_value: int
    subject: str | None
    start_date: date | None
    progress_value: float
    completion_percentage: float
    remaining_value: float
    deadline: date | None
    status: GoalStatus
    is_overdue: bool
    days_left: int | None
    required_per_week: float | None
    current_per_week: float
    created_at: datetime
    updated_at: datetime


class GoalListResponse(BaseModel):
    items: list[GoalResponse]
    active_count: int
    completed_count: int
    archived_count: int
    overdue_count: int


class GoalProgressSummary(BaseModel):
    completed: float
    active_goals: int
