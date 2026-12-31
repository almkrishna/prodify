"""add consistency preferences, takeaways, import refs and activity reviews

Revision ID: 20261018_0006
Revises: 20260706_0005
Create Date: 2026-10-18 00:06:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261018_0006"
down_revision: str | Sequence[str] | None = "20260706_0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

key_type = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(
            sa.Column("weekly_target_days", sa.Integer(), nullable=False, server_default="5")
        )
        batch.add_column(sa.Column("github_username", sa.String(length=100), nullable=True))

    with op.batch_alter_table("activities") as batch:
        batch.add_column(sa.Column("takeaway", sa.String(length=500), nullable=True))
        batch.add_column(
            sa.Column("source", sa.String(length=20), nullable=False, server_default="manual")
        )
        batch.add_column(sa.Column("external_ref", sa.String(length=255), nullable=True))
        batch.create_index("ix_activities_user_external_ref", ["user_id", "external_ref"])

    op.create_table(
        "activity_reviews",
        sa.Column("id", key_type, autoincrement=True, nullable=False),
        sa.Column("user_id", key_type, nullable=False),
        sa.Column("activity_id", key_type, nullable=False),
        sa.Column("stage_days", sa.Integer(), nullable=False),
        sa.Column("recall_rating", sa.Integer(), nullable=False),
        sa.Column(
            "reviewed_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["activity_id"], ["activities.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("activity_id", "stage_days", name="uq_activity_reviews_activity_stage"),
    )
    op.create_index("ix_activity_reviews_user_id", "activity_reviews", ["user_id"])
    op.create_index("ix_activity_reviews_activity_id", "activity_reviews", ["activity_id"])
    op.create_index(
        "ix_activity_reviews_user_reviewed", "activity_reviews", ["user_id", "reviewed_at"]
    )


def downgrade() -> None:
    op.drop_index("ix_activity_reviews_user_reviewed", table_name="activity_reviews")
    op.drop_index("ix_activity_reviews_activity_id", table_name="activity_reviews")
    op.drop_index("ix_activity_reviews_user_id", table_name="activity_reviews")
    op.drop_table("activity_reviews")

    with op.batch_alter_table("activities") as batch:
        batch.drop_index("ix_activities_user_external_ref")
        batch.drop_column("external_ref")
        batch.drop_column("source")
        batch.drop_column("takeaway")

    with op.batch_alter_table("users") as batch:
        batch.drop_column("github_username")
        batch.drop_column("weekly_target_days")
