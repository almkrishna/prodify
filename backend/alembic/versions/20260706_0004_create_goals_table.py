"""create goals table

Revision ID: 20260706_0004
Revises: 20260706_0003
Create Date: 2026-07-06 00:04:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260706_0004"
down_revision: str | Sequence[str] | None = "20260706_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# BIGINT on MySQL; plain INTEGER on SQLite so autoincrement primary keys work there too.
key_type = sa.BigInteger().with_variant(sa.Integer(), "sqlite")

goal_type_enum = sa.Enum("Hours", "Problems", "Sessions", name="goaltype")
goal_status_enum = sa.Enum("Active", "Completed", "Archived", name="goalstatus")


def upgrade() -> None:
    op.create_table(
        "goals",
        sa.Column("id", key_type, autoincrement=True, nullable=False),
        sa.Column("user_id", key_type, nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("goal_type", goal_type_enum, nullable=False),
        sa.Column("target_value", sa.Integer(), nullable=False),
        sa.Column("deadline", sa.Date(), nullable=True),
        sa.Column("status", goal_status_enum, nullable=False),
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
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_goals_deadline", "goals", ["deadline"])
    op.create_index("ix_goals_status", "goals", ["status"])
    op.create_index("ix_goals_user_id", "goals", ["user_id"])
    op.create_index(
        "ix_goals_user_status_deadline",
        "goals",
        ["user_id", "status", "deadline"],
    )


def downgrade() -> None:
    op.drop_index("ix_goals_user_status_deadline", table_name="goals")
    op.drop_index("ix_goals_user_id", table_name="goals")
    op.drop_index("ix_goals_status", table_name="goals")
    op.drop_index("ix_goals_deadline", table_name="goals")
    op.drop_table("goals")
