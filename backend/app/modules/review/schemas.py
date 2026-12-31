from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ReviewStage = Literal[3, 7, 30]


class PeriodStats(BaseModel):
    start_date: date
    end_date: date
    total_hours: float
    study_hours: float
    coding_hours: float
    sessions: int
    days_active: int
    problems_solved: int
    average_focus: float | None
    top_subject: str | None
    takeaways_written: int


class Suggestion(BaseModel):
    kind: str
    title: str
    description: str
    action_label: str | None = None
    action_path: str | None = None


class TakeawayItem(BaseModel):
    activity_id: int
    activity_date: date
    activity_name: str
    subject: str | None
    takeaway: str


class WeeklyReviewResponse(BaseModel):
    generated_for: date
    current: PeriodStats
    previous: PeriodStats
    previous_to_date: PeriodStats  # last week up to the same weekday, for a fair comparison
    consistency_status: Literal["achieved", "on_track", "at_risk", "missed"]
    target_days: int
    weeks_streak: int
    best_start_hour: int | None
    suggestions: list[Suggestion]
    takeaways: list[TakeawayItem]


class ReviewPrompt(BaseModel):
    activity_id: int
    activity_name: str
    subject: str | None
    topic: str | None
    takeaway: str
    activity_date: date
    stage_days: ReviewStage
    due_date: date


class ReviewPromptsResponse(BaseModel):
    items: list[ReviewPrompt]
    total_due: int
    next_due_date: date | None  # the next upcoming check when nothing is due


class RecordReviewRequest(BaseModel):
    activity_id: int = Field(gt=0)
    stage_days: ReviewStage
    recall_rating: int = Field(ge=1, le=3, description="1 = forgot, 2 = partly, 3 = recalled")


class ReviewRecordResponse(BaseModel):
    id: int
    activity_id: int
    stage_days: int
    recall_rating: int
    reviewed_at: datetime

    model_config = ConfigDict(from_attributes=True)
