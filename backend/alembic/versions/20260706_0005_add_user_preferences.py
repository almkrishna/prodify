"""add user preferences

Revision ID: 20260706_0005
Revises: 20260706_0004
Create Date: 2026-07-06 00:05:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20260706_0005"
down_revision: str | Sequence[str] | None = "20260706_0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("theme_preference", sa.String(length=20), nullable=False, server_default="dark"),
    )
    op.add_column(
        "users",
        sa.Column("timezone", sa.String(length=64), nullable=False, server_default="UTC"),
    )
    with op.batch_alter_table("users") as batch:
        batch.alter_column("theme_preference", server_default=None)
        batch.alter_column("timezone", server_default=None)


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_column("timezone")
        batch.drop_column("theme_preference")
