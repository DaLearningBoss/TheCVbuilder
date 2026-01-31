"""add section_meta column to cvs

Revision ID: 002
Revises: 001
Create Date: 2026-01-31

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "002"
down_revision: Union[str, Sequence[str], None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add section_meta JSON column to cvs table."""
    op.add_column(
        "cvs",
        sa.Column("section_meta", sa.JSON(), nullable=True, server_default="{}"),
    )


def downgrade() -> None:
    """Remove section_meta column from cvs table."""
    op.drop_column("cvs", "section_meta")
