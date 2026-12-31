from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.goals.models import GoalStatus, GoalType


class GoalBase(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    goal_type: GoalType
    target_value: int = Field(gt=0, le=100000)
    deadline: date | None = None
    status: GoalStatus = GoalStatus.ACTIVE

    @field_validator("title", "description", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        if isinstance(value, str):
            normalized = value.strip()
            return normalized or None

        return value


class GoalCreateRequest(GoalBase):
    pass


class GoalUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=5000)
    goal_type: GoalType | None = None
    target_value: int | None = Field(default=None, gt=0, le=100000)
    deadline: date | None = None
    status: GoalStatus | None = None

    @field_validator("title", "description", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> object:
        if isinstance(value, str):
            normalized = value.strip()
            return normalized or None

        return value


class GoalResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: str | None
    goal_type: GoalType
    target_value: int
    progress_value: float
    completion_percentage: float
    remaining_value: float
    deadline: date | None
    status: GoalStatus
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class GoalListResponse(BaseModel):
    items: list[GoalResponse]
    active_count: int
    completed_count: int
    archived_count: int
    overdue_count: int
