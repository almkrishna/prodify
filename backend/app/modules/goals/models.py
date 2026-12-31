from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.core.database import Base, PrimaryKeyInteger


class GoalType(StrEnum):
    HOURS = "Hours"
    PROBLEMS = "Problems"
    SESSIONS = "Sessions"


class GoalStatus(StrEnum):
    ACTIVE = "Active"
    COMPLETED = "Completed"
    ARCHIVED = "Archived"


class Goal(Base):
    __tablename__ = "goals"
    __table_args__ = (Index("ix_goals_user_status_deadline", "user_id", "status", "deadline"),)

    id: Mapped[int] = mapped_column(PrimaryKeyInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        PrimaryKeyInteger,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    goal_type: Mapped[GoalType] = mapped_column(
        Enum(
            GoalType,
            values_callable=lambda values: [item.value for item in values],
            name="goaltype",
        ),
        nullable=False,
    )
    target_value: Mapped[int] = mapped_column(Integer, nullable=False)
    # Scope: only sessions on this subject / from this day count. NULL = no limit.
    subject: Mapped[str | None] = mapped_column(String(100), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    deadline: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    status: Mapped[GoalStatus] = mapped_column(
        Enum(
            GoalStatus,
            values_callable=lambda values: [item.value for item in values],
            name="goalstatus",
        ),
        nullable=False,
        default=GoalStatus.ACTIVE,
        index=True,
    )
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
