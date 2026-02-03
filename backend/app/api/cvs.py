import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlmodel import Session, select

from app.api.deps import get_current_user, is_pro_user
from app.core.database import get_session
from app.models.cv import CV
from app.models.user import User
from app.services.templates import is_template_pro

router = APIRouter(prefix="/cvs", tags=["cvs"])

# Tier limits
FREE_CV_LIMIT = 1


# ---------- Schemas ----------


class CVCreateRequest(BaseModel):
    title: str = "Untitled CV"


class CVUpdateRequest(BaseModel):
    title: str | None = None
    content: dict | None = None
    section_order: list[str] | None = None
    section_meta: dict | None = None
    target_role: str | None = None
    template_id: str | None = None
    template_customization: dict | None = None


class CVResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    target_role: str | None
    template_id: str
    template_customization: dict
    content: dict
    section_order: list[str]
    section_meta: dict
    is_draft: bool
    created_at: datetime
    updated_at: datetime


# ---------- Endpoints ----------


@router.get("", response_model=list[CVResponse])
def list_cvs(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    cvs = session.exec(
        select(CV).where(CV.user_id == current_user.id).order_by(CV.updated_at.desc())
    ).all()
    return cvs


@router.post("", response_model=CVResponse, status_code=201)
def create_cv(
    body: CVCreateRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    # Check CV limit for free users
    if not is_pro_user(current_user):
        cv_count = session.exec(
            select(CV).where(CV.user_id == current_user.id)
        ).all()
        if len(cv_count) >= FREE_CV_LIMIT:
            raise HTTPException(
                status_code=403,
                detail={
                    "error": "cv_limit_reached",
                    "message": f"Free users can create up to {FREE_CV_LIMIT} CV. Upgrade to Pro for unlimited CVs.",
                    "upgrade_url": "/settings/subscription",
                    "current_count": len(cv_count),
                    "limit": FREE_CV_LIMIT
                }
            )

    cv = CV(
        user_id=current_user.id,
        title=body.title,
    )
    session.add(cv)
    session.commit()
    session.refresh(cv)
    return cv


@router.get("/{cv_id}", response_model=CVResponse)
def get_cv(
    cv_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    cv = session.exec(select(CV).where(CV.id == cv_id)).first()
    if cv is None or cv.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="CV not found")
    return cv


@router.put("/{cv_id}", response_model=CVResponse)
def update_cv(
    cv_id: uuid.UUID,
    body: CVUpdateRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    cv = session.exec(select(CV).where(CV.id == cv_id)).first()
    if cv is None or cv.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="CV not found")

    # Check template tier if template_id is being changed
    if body.template_id is not None and body.template_id != cv.template_id:
        if not is_pro_user(current_user) and is_template_pro(body.template_id):
            raise HTTPException(
                status_code=403,
                detail={
                    "error": "pro_template_required",
                    "message": "This template requires a Pro subscription",
                    "upgrade_url": "/settings/subscription",
                    "template_id": body.template_id
                }
            )

    update_data = body.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(cv, key, value)

    cv.updated_at = datetime.utcnow()
    session.add(cv)
    session.commit()
    session.refresh(cv)
    return cv


@router.delete("/{cv_id}", status_code=204)
def delete_cv(
    cv_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    cv = session.exec(select(CV).where(CV.id == cv_id)).first()
    if cv is None or cv.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="CV not found")
    session.delete(cv)
    session.commit()
    return Response(status_code=204)


@router.post("/{cv_id}/duplicate", response_model=CVResponse, status_code=201)
def duplicate_cv(
    cv_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    cv = session.exec(select(CV).where(CV.id == cv_id)).first()
    if cv is None or cv.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="CV not found")

    # Check CV limit for free users
    if not is_pro_user(current_user):
        cv_count = session.exec(
            select(CV).where(CV.user_id == current_user.id)
        ).all()
        if len(cv_count) >= FREE_CV_LIMIT:
            raise HTTPException(
                status_code=403,
                detail={
                    "error": "cv_limit_reached",
                    "message": f"Free users can create up to {FREE_CV_LIMIT} CV. Upgrade to Pro for unlimited CVs.",
                    "upgrade_url": "/settings/subscription",
                    "current_count": len(cv_count),
                    "limit": FREE_CV_LIMIT
                }
            )

    new_cv = CV(
        user_id=current_user.id,
        title=f"{cv.title} (Copy)",
        target_role=cv.target_role,
        template_id=cv.template_id,
        template_customization=cv.template_customization,
        content=cv.content,
        section_order=cv.section_order,
        section_meta=cv.section_meta,
        is_draft=True,
    )
    session.add(new_cv)
    session.commit()
    session.refresh(new_cv)
    return new_cv
