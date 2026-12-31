from datetime import date

from pydantic import BaseModel


class DateRangeParams(BaseModel):
    range: str | None = "7d"


class StudyAnalyticsPoint(BaseModel):
    activity_date: str
    study_hours: float
    total_minutes: int


class StudyAnalyticsResponse(BaseModel):
    items: list[StudyAnalyticsPoint]


class CodingAnalyticsPoint(BaseModel):
    activity_date: str
    coding_hours: float
    problems_solved: int


class CodingAnalyticsResponse(BaseModel):
    items: list[CodingAnalyticsPoint]


class ComparisonAnalyticsPoint(BaseModel):
    activity_date: str
    study_hours: float
    coding_hours: float


class ComparisonAnalyticsResponse(BaseModel):
    items: list[ComparisonAnalyticsPoint]


class SubjectDistributionItem(BaseModel):
    subject: str
    total_minutes: int
    percentage: float


class SubjectDistributionResponse(BaseModel):
    items: list[SubjectDistributionItem]


class LanguageDistributionItem(BaseModel):
    language: str
    total_minutes: int
    problems_solved: int
    percentage: float


class LanguageDistributionResponse(BaseModel):
    items: list[LanguageDistributionItem]


class HeatmapPoint(BaseModel):
    activity_date: date
    total_minutes: int
    level: int


class HeatmapResponse(BaseModel):
    items: list[HeatmapPoint]


class Insight(BaseModel):
    type: str
    title: str
    description: str
    value: str | None = None


class AnalyticsSummary(BaseModel):
    current_streak: int
    longest_streak: int
    average_study_session_hours: float
    average_coding_session_hours: float
    most_productive_day: str | None
    most_studied_subject: str | None


class InsightsResponse(BaseModel):
    items: list[Insight]
    summary: AnalyticsSummary
