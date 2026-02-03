import uuid
from datetime import datetime

from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    email: str = Field(unique=True, index=True, max_length=255)
    hashed_password: str = Field(max_length=255)
    full_name: str | None = Field(default=None, max_length=255)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Subscription fields
    subscription_tier: str = Field(default="free", max_length=20)  # "free" | "pro"
    stripe_customer_id: str | None = Field(default=None, max_length=255, index=True)
    subscription_status: str = Field(default="none", max_length=20)  # "none" | "active" | "past_due" | "canceled"
    tier_valid_until: datetime | None = Field(default=None)
