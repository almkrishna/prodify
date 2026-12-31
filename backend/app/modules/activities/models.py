from datetime import date, datetime, time
from enum import StrEnum

from sqlalchemy import (
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.core.database import Base, PrimaryKeyInteger


class ActivityType(StrEnum):
    STUDY = "Study"
    CODING = "Coding"
    READING = "Reading"
    PROJECT = "Project"
    RESEARCH = "Research"
    INTERVIEW = "Interview"
    DOCUMENTATION = "Documentation"
    COURSE = "Course"


class Activity(Base):
    __tablename__ = "activities"
    __table_args__ = (
        Index("ix_activities_user_date", "user_id", "activity_date"),
        Index("ix_activities_user_type_date", "user_id", "activity_type", "activity_date"),
        Index("ix_activities_user_deleted_date", "user_id", "deleted_at", "activity_date"),
        Index("ix_activities_user_external_ref", "user_id", "external_ref"),
    )

    id: Mapped[int] = mapped_column(PrimaryKeyInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PrimaryKeyInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    activity_type: Mapped[ActivityType] = mapped_column(
        Enum(
            ActivityType,
            values_callable=lambda values: [item.value for item in values],
            name="activitytype",
        ),
        nullable=False,
        index=True,
    )
    activity_name: Mapped[str] = mapped_column(String(255), nullable=False)
    subject: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    topic: Mapped[str | None] = mapped_column(String(255), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    activity_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    difficulty: Mapped[int | None] = mapped_column(Integer, nullable=True)
    focus_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    takeaway: Mapped[str | None] = mapped_column(String(500), nullable=True)
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="manual")
    external_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    coding_details: Mapped["CodingDetails | None"] = relationship(
        back_populates="activity",
        cascade="all, delete-orphan",
        uselist=False,
    )
    reviews: Mapped[list["ActivityReview"]] = relationship(
        back_populates="activity",
        cascade="all, delete-orphan",
    )


class CodingDetails(Base):
    __tablename__ = "coding_details"

    id: Mapped[int] = mapped_column(PrimaryKeyInteger, primary_key=True, autoincrement=True)
    activity_id: Mapped[int] = mapped_column(
        PrimaryKeyInteger,
        ForeignKey("activities.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    language: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    platform: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    project_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    problem_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    problems_solved: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    repository_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    activity: Mapped[Activity] = relationship(back_populates="coding_details")


class ActivityReview(Base):
    """A spaced-review check-in on a session's takeaway (3, 7 or 30 days later)."""

    __tablename__ = "activity_reviews"
    __table_args__ = (
        UniqueConstraint("activity_id", "stage_days", name="uq_activity_reviews_activity_stage"),
        Index("ix_activity_reviews_user_reviewed", "user_id", "reviewed_at"),
    )

    id: Mapped[int] = mapped_column(PrimaryKeyInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PrimaryKeyInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    activity_id: Mapped[int] = mapped_column(
        PrimaryKeyInteger,
        ForeignKey("activities.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    stage_days: Mapped[int] = mapped_column(Integer, nullable=False)
    recall_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    reviewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    activity: Mapped[Activity] = relationship(back_populates="reviews")
