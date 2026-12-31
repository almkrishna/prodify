"""create coding details table

Revision ID: 20260706_0003
Revises: 20260706_0002
Create Date: 2026-07-06 00:03:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260706_0003"
down_revision: str | Sequence[str] | None = "20260706_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# BIGINT on MySQL; plain INTEGER on SQLite so autoincrement primary keys work there too.
key_type = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    op.create_table(
        "coding_details",
        sa.Column("id", key_type, autoincrement=True, nullable=False),
        sa.Column("activity_id", key_type, nullable=False),
        sa.Column("language", sa.String(length=100), nullable=True),
        sa.Column("platform", sa.String(length=100), nullable=True),
        sa.Column("project_name", sa.String(length=255), nullable=True),
        sa.Column("problem_name", sa.String(length=255), nullable=True),
        sa.Column("problems_solved", sa.Integer(), nullable=False),
        sa.Column("repository_url", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["activity_id"], ["activities.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_coding_details_activity_id",
        "coding_details",
        ["activity_id"],
        unique=True,
    )
    op.create_index("ix_coding_details_language", "coding_details", ["language"])
    op.create_index("ix_coding_details_platform", "coding_details", ["platform"])


def downgrade() -> None:
    op.drop_index("ix_coding_details_platform", table_name="coding_details")
    op.drop_index("ix_coding_details_language", table_name="coding_details")
    op.drop_index("ix_coding_details_activity_id", table_name="coding_details")
    op.drop_table("coding_details")
