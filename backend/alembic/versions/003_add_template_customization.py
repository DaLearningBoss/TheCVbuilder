"""add template_customization column to cvs

Revision ID: 003
Revises: 002
Create Date: 2026-01-31

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "003"
down_revision: Union[str, Sequence[str], None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add template_customization JSON column and update default template_id."""
    op.add_column(
        "cvs",
        sa.Column("template_customization", sa.JSON(), nullable=True, server_default="{}"),
    )
    # Update existing rows from old default to new template registry default
    op.execute("UPDATE cvs SET template_id = 'corporate-classic' WHERE template_id = 'professional-1'")


def downgrade() -> None:
    """Remove template_customization column and revert template_id default."""
    op.execute("UPDATE cvs SET template_id = 'professional-1' WHERE template_id = 'corporate-classic'")
    op.drop_column("cvs", "template_customization")
