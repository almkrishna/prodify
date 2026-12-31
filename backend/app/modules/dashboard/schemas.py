from datetime import date
from typing import Literal

from pydantic import BaseModel

from app.modules.activities.schemas import ActivityResponse
from app.modules.goals.schemas import GoalProgressSummary


class TodaySummary(BaseModel):
    study_hours: float
    coding_hours: float
    total_learning_hours: float
    problems_solved: int
    sessions: int


class StreakSummary(BaseModel):
    current: int
    longest: int


class ConsistencySummary(BaseModel):
    week_start: date
    week_end: date
    target_days: int
    days_active: int
    days_remaining: int
    status: Literal["achieved", "on_track", "at_risk", "missed"]
    weeks_streak: int
    active_weekdays: list[int]


class MiniChartPoint(BaseModel):
    activity_date: date
    study_hours: float
    coding_hours: float


class DashboardResponse(BaseModel):
    local_date: date  # today in the user's time zone, which the browser may not share
    today: TodaySummary
    streak: StreakSummary
    consistency: ConsistencySummary
    goal_progress: GoalProgressSummary | None
    recent_activities: list[ActivityResponse]
    mini_chart: list[MiniChartPoint]
    due_reviews: int
    has_activity_data: bool
