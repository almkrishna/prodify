"""scope goals by subject and start date, allow a recall stage to be repeated

Revision ID: 20261231_0007
Revises: 20261018_0006
Create Date: 2026-12-31 00:07:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261231_0007"
down_revision: str | Sequence[str] | None = "20261018_0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("goals") as batch:
        batch.add_column(sa.Column("subject", sa.String(length=100), nullable=True))
        batch.add_column(sa.Column("start_date", sa.Date(), nullable=True))

    # A forgotten takeaway goes back to the 3-day stage, so a stage can recur.
    with op.batch_alter_table("activity_reviews") as batch:
        batch.drop_constraint("uq_activity_reviews_activity_stage", type_="unique")


def downgrade() -> None:
    # The old constraint allows one row per stage: keep the latest answer of each.
    op.execute(
        "DELETE FROM activity_reviews WHERE id NOT IN ("
        "SELECT keep_id FROM (SELECT MAX(id) AS keep_id FROM activity_reviews "
        "GROUP BY activity_id, stage_days) AS latest)"
    )
    with op.batch_alter_table("activity_reviews") as batch:
        batch.create_unique_constraint(
            "uq_activity_reviews_activity_stage", ["activity_id", "stage_days"]
        )

    with op.batch_alter_table("goals") as batch:
        batch.drop_column("start_date")
        batch.drop_column("subject")
