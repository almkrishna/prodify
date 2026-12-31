"""create activities table

Revision ID: 20260706_0002
Revises: 20260706_0001
Create Date: 2026-07-06 00:02:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260706_0002"
down_revision: str | Sequence[str] | None = "20260706_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# BIGINT on MySQL; plain INTEGER on SQLite so autoincrement primary keys work there too.
key_type = sa.BigInteger().with_variant(sa.Integer(), "sqlite")

activity_type_enum = sa.Enum(
    "Study",
    "Coding",
    "Reading",
    "Project",
    "Research",
    "Interview",
    "Documentation",
    "Course",
    name="activitytype",
)


def upgrade() -> None:
    op.create_table(
        "activities",
        sa.Column("id", key_type, autoincrement=True, nullable=False),
        sa.Column("user_id", key_type, nullable=False),
        sa.Column("activity_type", activity_type_enum, nullable=False),
        sa.Column("activity_name", sa.String(length=255), nullable=False),
        sa.Column("subject", sa.String(length=100), nullable=True),
        sa.Column("topic", sa.String(length=255), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("activity_date", sa.Date(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column("difficulty", sa.Integer(), nullable=True),
        sa.Column("focus_rating", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_activities_activity_date", "activities", ["activity_date"])
    op.create_index("ix_activities_activity_type", "activities", ["activity_type"])
    op.create_index("ix_activities_created_at", "activities", ["created_at"])
    op.create_index("ix_activities_subject", "activities", ["subject"])
    op.create_index("ix_activities_user_date", "activities", ["user_id", "activity_date"])
    op.create_index(
        "ix_activities_user_deleted_date",
        "activities",
        ["user_id", "deleted_at", "activity_date"],
    )
    op.create_index(
        "ix_activities_user_type_date",
        "activities",
        ["user_id", "activity_type", "activity_date"],
    )
    op.create_index("ix_activities_user_id", "activities", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_activities_user_id", table_name="activities")
    op.drop_index("ix_activities_user_type_date", table_name="activities")
    op.drop_index("ix_activities_user_deleted_date", table_name="activities")
    op.drop_index("ix_activities_user_date", table_name="activities")
    op.drop_index("ix_activities_subject", table_name="activities")
    op.drop_index("ix_activities_created_at", table_name="activities")
    op.drop_index("ix_activities_activity_type", table_name="activities")
    op.drop_index("ix_activities_activity_date", table_name="activities")
    op.drop_table("activities")
