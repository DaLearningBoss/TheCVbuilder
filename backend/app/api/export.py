"""Export API endpoints for PDF and DOCX generation."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlmodel import Session, select

from app.api.deps import get_current_user, require_pro
from app.core.database import get_session
from app.models.cv import CV
from app.models.user import User
from app.services.docx_generator import generate_docx
from app.services.filename import generate_filename
from app.services.pdf_generator import generate_pdf

router = APIRouter(prefix="/cvs", tags=["export"])


class ExportRequest(BaseModel):
    page_size: str = "letter"  # "letter" or "a4"


def _get_cv_or_404(cv_id: uuid.UUID, user: User, session: Session) -> CV:
    """Fetch a CV and verify ownership."""
    cv = session.exec(select(CV).where(CV.id == cv_id)).first()
    if cv is None or cv.user_id != user.id:
        raise HTTPException(status_code=404, detail="CV not found")
    return cv


@router.post("/{cv_id}/export/pdf")
def export_pdf(
    cv_id: uuid.UUID,
    body: ExportRequest,
    disposition: str = Query(default="attachment", pattern="^(inline|attachment)$"),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Export a CV as PDF. Use disposition=inline for preview, attachment for download."""
    cv = _get_cv_or_404(cv_id, current_user, session)

    pdf_buf = generate_pdf(
        content=cv.content,
        template_id=cv.template_id,
        customization=cv.template_customization,
        section_order=cv.section_order,
        section_meta=cv.section_meta,
        page_size=body.page_size,
    )

    full_name = (cv.content or {}).get("personal_details", {}).get("full_name")
    filename = generate_filename(full_name, cv.target_role, "pdf")

    return StreamingResponse(
        pdf_buf,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'{disposition}; filename="{filename}"',
        },
    )


@router.post("/{cv_id}/export/docx")
def export_docx(
    cv_id: uuid.UUID,
    body: ExportRequest,
    current_user: User = Depends(require_pro),
    session: Session = Depends(get_session),
):
    """Export a CV as DOCX. Requires Pro subscription."""
    cv = _get_cv_or_404(cv_id, current_user, session)

    docx_buf = generate_docx(
        content=cv.content,
        template_id=cv.template_id,
        customization=cv.template_customization,
        section_order=cv.section_order,
        section_meta=cv.section_meta,
        page_size=body.page_size,
    )

    full_name = (cv.content or {}).get("personal_details", {}).get("full_name")
    filename = generate_filename(full_name, cv.target_role, "docx")

    return StreamingResponse(
        docx_buf,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )
