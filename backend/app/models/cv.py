import uuid
from datetime import datetime

from sqlalchemy import JSON
from sqlmodel import Column, Field, SQLModel


class CV(SQLModel, table=True):
    __tablename__ = "cvs"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="users.id", index=True)
    title: str = Field(default="Untitled CV", max_length=255)
    target_role: str | None = Field(default=None, max_length=255)
    template_id: str = Field(default="corporate-classic", max_length=100)
    template_customization: dict = Field(default_factory=dict, sa_column=Column(JSON))
    content: dict = Field(default_factory=dict, sa_column=Column(JSON))
    section_order: list[str] = Field(
        default_factory=lambda: [
            "personal_details",
            "summary",
            "experience",
            "education",
            "skills",
            "certifications",
            "projects",
        ],
        sa_column=Column(JSON),
    )
    section_meta: dict = Field(default_factory=dict, sa_column=Column(JSON))
    is_draft: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
