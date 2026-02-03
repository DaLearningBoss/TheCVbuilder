"""add subscription fields to users table

Revision ID: 004
Revises: 003
Create Date: 2026-02-03

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "004"
down_revision: Union[str, Sequence[str], None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add subscription fields to users table."""
    op.add_column("users", sa.Column("subscription_tier", sa.String(length=20), nullable=False, server_default="free"))
    op.add_column("users", sa.Column("stripe_customer_id", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("subscription_status", sa.String(length=20), nullable=False, server_default="none"))
    op.add_column("users", sa.Column("tier_valid_until", sa.DateTime(), nullable=True))

    # Index for webhook customer lookups
    op.create_index("ix_users_stripe_customer_id", "users", ["stripe_customer_id"])


def downgrade() -> None:
    """Remove subscription fields from users table."""
    op.drop_index("ix_users_stripe_customer_id", table_name="users")
    op.drop_column("users", "tier_valid_until")
    op.drop_column("users", "subscription_status")
    op.drop_column("users", "stripe_customer_id")
    op.drop_column("users", "subscription_tier")
