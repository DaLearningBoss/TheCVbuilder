import uuid
from datetime import datetime, timezone

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session, select

from app.core.config import settings
from app.core.database import get_session
from app.core.security import decode_access_token
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_PREFIX}/auth/login"
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: Session = Depends(get_session),
) -> User:
    user_id_str = decode_access_token(token)
    if user_id_str is None:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        user_id = uuid.UUID(user_id_str)
    except (ValueError, AttributeError):
        raise HTTPException(status_code=401, detail="Not authenticated")

    user = session.exec(select(User).where(User.id == user_id)).first()
    if user is None or not user.is_active:
        raise HTTPException(status_code=401, detail="Not authenticated")

    return user


def is_pro_user(user: User) -> bool:
    """Check if user has active Pro subscription.

    A user is Pro if:
    - subscription_tier is "pro" AND
    - (subscription_status is "active" OR tier_valid_until is in the future)

    The tier_valid_until check handles grace period after cancellation.
    """
    if user.subscription_tier != "pro":
        return False
    if user.subscription_status == "active":
        return True
    # Grace period: canceled but still within billing period
    if user.tier_valid_until and user.tier_valid_until > datetime.now(timezone.utc):
        return True
    return False


def require_pro(user: User = Depends(get_current_user)) -> User:
    """Dependency that raises 403 if user is not Pro.

    Use as: current_user: User = Depends(require_pro)
    """
    if not is_pro_user(user):
        raise HTTPException(
            status_code=403,
            detail={
                "error": "pro_required",
                "message": "This feature requires a Pro subscription",
                "upgrade_url": "/settings/subscription"
            }
        )
    return user
