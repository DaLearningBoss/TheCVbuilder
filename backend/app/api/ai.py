import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator

from app.api.deps import get_current_user
from app.core.config import settings
from app.models.user import User
from app.services.ai_service import improve_bullet

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])

VALID_TONES = {"conservative", "modern", "executive"}


class ImproveBulletRequest(BaseModel):
    bullet: str
    context: dict = {}
    tone: str = "modern"

    @field_validator("bullet")
    @classmethod
    def bullet_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Bullet text must not be empty")
        return v.strip()

    @field_validator("tone")
    @classmethod
    def tone_valid(cls, v: str) -> str:
        if v not in VALID_TONES:
            raise ValueError(f"Tone must be one of: {', '.join(sorted(VALID_TONES))}")
        return v


class BulletSuggestion(BaseModel):
    text: str
    rationale: str


class ImproveBulletResponse(BaseModel):
    suggestions: list[BulletSuggestion]


@router.post("/improve-bullet", response_model=ImproveBulletResponse)
def improve_bullet_endpoint(
    body: ImproveBulletRequest,
    _user: User = Depends(get_current_user),
):
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI features are not configured. Set OPENAI_API_KEY to enable.",
        )

    try:
        suggestions = improve_bullet(
            bullet=body.bullet,
            context=body.context,
            tone=body.tone,
        )
    except Exception as exc:
        logger.exception("OpenAI API call failed")
        raise HTTPException(
            status_code=502,
            detail=f"AI service error: {exc}",
        )

    return ImproveBulletResponse(
        suggestions=[BulletSuggestion(**s) for s in suggestions]
    )
