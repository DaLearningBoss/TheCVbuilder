import logging

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, field_validator

from app.api.deps import get_current_user
from app.core.config import settings
from app.models.user import User
from app.services.ai_service import improve_bullet
from app.services.cv_import_service import (
    extract_text_from_docx,
    extract_text_from_pdf,
    parse_cv_text,
)
from app.services.jd_analysis_service import analyze_job_description
from app.services.gap_suggestion_service import suggest_gap_framing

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


# ---------- JD Analysis ----------


class AnalyzeJDRequest(BaseModel):
    job_description: str
    cv_content: dict
    target_role: str | None = None

    @field_validator("job_description")
    @classmethod
    def jd_min_length(cls, v: str) -> str:
        if len(v.strip()) < 50:
            raise ValueError("Job description must be at least 50 characters")
        return v.strip()


class KeywordMatch(BaseModel):
    keyword: str
    found_in: list[str]


class KeywordSuggestion(BaseModel):
    keyword: str
    importance: str
    suggestion: str


class AnalyzeJDResponse(BaseModel):
    matched_keywords: list[KeywordMatch]
    missing_keywords: list[KeywordSuggestion]
    overall_match_score: int
    summary: str


@router.post("/analyze-jd", response_model=AnalyzeJDResponse)
def analyze_jd_endpoint(
    body: AnalyzeJDRequest,
    _user: User = Depends(get_current_user),
):
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI features are not configured. Set OPENAI_API_KEY to enable.",
        )

    try:
        result = analyze_job_description(
            job_description=body.job_description,
            cv_content=body.cv_content,
            target_role=body.target_role,
        )
    except Exception as exc:
        logger.exception("OpenAI API call failed for JD analysis")
        raise HTTPException(
            status_code=502,
            detail=f"AI service error: {exc}",
        )

    return AnalyzeJDResponse(
        matched_keywords=[KeywordMatch(**k) for k in result.get("matched_keywords", [])],
        missing_keywords=[KeywordSuggestion(**k) for k in result.get("missing_keywords", [])],
        overall_match_score=result.get("overall_match_score", 0),
        summary=result.get("summary", ""),
    )


# ---------- Gap Framing ----------


class SuggestGapFramingRequest(BaseModel):
    gap_start: str
    gap_end: str
    gap_months: int
    role_before: str | None = None
    role_after: str | None = None
    cv_context: dict = {}


class GapFramingSuggestion(BaseModel):
    framing_type: str
    title: str
    description: str
    rationale: str


class SuggestGapFramingResponse(BaseModel):
    suggestions: list[GapFramingSuggestion]


@router.post("/suggest-gap-framing", response_model=SuggestGapFramingResponse)
def suggest_gap_framing_endpoint(
    body: SuggestGapFramingRequest,
    _user: User = Depends(get_current_user),
):
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI features are not configured. Set OPENAI_API_KEY to enable.",
        )

    try:
        suggestions = suggest_gap_framing(
            gap_start=body.gap_start,
            gap_end=body.gap_end,
            gap_months=body.gap_months,
            role_before=body.role_before,
            role_after=body.role_after,
            cv_context=body.cv_context,
        )
    except Exception as exc:
        logger.exception("OpenAI API call failed for gap framing")
        raise HTTPException(
            status_code=502,
            detail=f"AI service error: {exc}",
        )

    return SuggestGapFramingResponse(
        suggestions=[GapFramingSuggestion(**s) for s in suggestions]
    )


# ---------- CV Import / Parsing ----------

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


class ParseCVTextRequest(BaseModel):
    text: str

    @field_validator("text")
    @classmethod
    def text_min_length(cls, v: str) -> str:
        if len(v.strip()) < 50:
            raise ValueError("CV text must be at least 50 characters")
        return v.strip()


class ParseCVResponse(BaseModel):
    parsed_content: dict


@router.post("/parse-cv/text", response_model=ParseCVResponse)
def parse_cv_text_endpoint(
    body: ParseCVTextRequest,
    _user: User = Depends(get_current_user),
):
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI features are not configured. Set OPENAI_API_KEY to enable.",
        )

    try:
        parsed = parse_cv_text(body.text)
    except Exception as exc:
        logger.exception("OpenAI API call failed for CV parsing")
        raise HTTPException(
            status_code=502,
            detail=f"AI service error: {exc}",
        )

    if not parsed:
        raise HTTPException(
            status_code=422,
            detail="Could not extract structured data from the provided text.",
        )

    return ParseCVResponse(parsed_content=parsed)


@router.post("/parse-cv/file", response_model=ParseCVResponse)
async def parse_cv_file_endpoint(
    file: UploadFile = File(...),
    _user: User = Depends(get_current_user),
):
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="AI features are not configured. Set OPENAI_API_KEY to enable.",
        )

    # Validate content type
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a PDF or DOCX file.",
        )

    # Read and validate size
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File is too large. Maximum size is 5 MB.",
        )

    # Extract text
    try:
        if file.content_type == "application/pdf":
            raw_text = extract_text_from_pdf(file_bytes)
        else:
            raw_text = extract_text_from_docx(file_bytes)
    except Exception as exc:
        logger.exception("Text extraction failed")
        raise HTTPException(
            status_code=422,
            detail=f"Could not extract text from file: {exc}",
        )

    if len(raw_text.strip()) < 50:
        raise HTTPException(
            status_code=422,
            detail="Could not extract enough text from the file. The file may be image-based or empty.",
        )

    # Parse with AI
    try:
        parsed = parse_cv_text(raw_text)
    except Exception as exc:
        logger.exception("OpenAI API call failed for CV file parsing")
        raise HTTPException(
            status_code=502,
            detail=f"AI service error: {exc}",
        )

    if not parsed:
        raise HTTPException(
            status_code=422,
            detail="Could not extract structured data from the file.",
        )

    return ParseCVResponse(parsed_content=parsed)
