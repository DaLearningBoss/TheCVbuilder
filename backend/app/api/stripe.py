from datetime import datetime

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import Session, select

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_session
from app.models.user import User

router = APIRouter(prefix="/stripe", tags=["stripe"])

# Initialize Stripe with secret key
stripe.api_key = settings.STRIPE_SECRET_KEY


class CheckoutRequest(BaseModel):
    price_type: str  # "monthly" or "yearly"
    success_url: str
    cancel_url: str


class CheckoutResponse(BaseModel):
    checkout_url: str
    session_id: str


class PortalRequest(BaseModel):
    return_url: str


class PortalResponse(BaseModel):
    portal_url: str


@router.post("/checkout", response_model=CheckoutResponse)
def create_checkout_session(
    body: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Create a Stripe Checkout session for Pro subscription."""

    # Validate price type
    if body.price_type == "monthly":
        price_id = settings.STRIPE_PRICE_ID_MONTHLY
    elif body.price_type == "yearly":
        price_id = settings.STRIPE_PRICE_ID_YEARLY
    else:
        raise HTTPException(status_code=400, detail="Invalid price_type. Must be 'monthly' or 'yearly'")

    if not price_id:
        raise HTTPException(status_code=500, detail="Stripe price not configured")

    try:
        # Create or reuse Stripe customer
        customer_id = current_user.stripe_customer_id
        if not customer_id:
            customer = stripe.Customer.create(
                email=current_user.email,
                metadata={"user_id": str(current_user.id)},
            )
            customer_id = customer.id
            # Persist customer_id immediately
            current_user.stripe_customer_id = customer_id
            current_user.updated_at = datetime.utcnow()
            session.add(current_user)
            session.commit()
            session.refresh(current_user)

        # Create Checkout Session
        checkout_session = stripe.checkout.Session.create(
            customer=customer_id,
            mode="subscription",
            payment_method_types=["card"],
            line_items=[
                {
                    "price": price_id,
                    "quantity": 1,
                }
            ],
            success_url=body.success_url,
            cancel_url=body.cancel_url,
            metadata={
                "user_id": str(current_user.id),
            },
            subscription_data={
                "metadata": {
                    "user_id": str(current_user.id),
                }
            },
        )

        return CheckoutResponse(
            checkout_url=checkout_session.url,
            session_id=checkout_session.id,
        )

    except stripe.StripeError as e:
        raise HTTPException(status_code=500, detail=f"Stripe error: {str(e)}")


@router.post("/portal", response_model=PortalResponse)
def create_portal_session(
    body: PortalRequest,
    current_user: User = Depends(get_current_user),
):
    """Create a Stripe Customer Portal session for subscription management."""

    if not current_user.stripe_customer_id:
        raise HTTPException(
            status_code=400,
            detail="No subscription found. Please subscribe first."
        )

    try:
        portal_session = stripe.billing_portal.Session.create(
            customer=current_user.stripe_customer_id,
            return_url=body.return_url,
        )

        return PortalResponse(portal_url=portal_session.url)

    except stripe.StripeError as e:
        raise HTTPException(status_code=500, detail=f"Stripe error: {str(e)}")


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    session: Session = Depends(get_session),
):
    """Handle Stripe webhook events for subscription state management."""

    # Get raw body for signature verification (CRITICAL: must be raw bytes, not parsed JSON)
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing stripe-signature header")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")

    # Handle subscription events
    event_type = event["type"]
    data = event["data"]["object"]

    if event_type == "checkout.session.completed":
        await handle_checkout_completed(data, session)
    elif event_type == "customer.subscription.created":
        await handle_subscription_created(data, session)
    elif event_type == "customer.subscription.updated":
        await handle_subscription_updated(data, session)
    elif event_type == "customer.subscription.deleted":
        await handle_subscription_deleted(data, session)
    elif event_type == "invoice.paid":
        await handle_invoice_paid(data, session)
    elif event_type == "invoice.payment_failed":
        await handle_payment_failed(data, session)

    return {"status": "ok"}


async def handle_checkout_completed(data: dict, session: Session):
    """Handle successful checkout - link customer to user, set tier to pro."""
    user_id = data.get("metadata", {}).get("user_id")
    customer_id = data.get("customer")

    if not user_id:
        return  # No user_id in metadata, skip

    user = session.exec(select(User).where(User.id == user_id)).first()
    if not user:
        return

    # Link Stripe customer to user
    user.stripe_customer_id = customer_id
    user.subscription_tier = "pro"
    user.subscription_status = "active"
    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()


async def handle_subscription_created(data: dict, session: Session):
    """Handle subscription created - set tier and period end."""
    customer_id = data.get("customer")
    status = data.get("status")
    current_period_end = data.get("current_period_end")

    user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if not user:
        return

    user.subscription_tier = "pro" if status == "active" else "free"
    user.subscription_status = status
    if current_period_end:
        user.tier_valid_until = datetime.utcfromtimestamp(current_period_end)
    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()


async def handle_subscription_updated(data: dict, session: Session):
    """Handle subscription update - update status and period end."""
    customer_id = data.get("customer")
    status = data.get("status")
    current_period_end = data.get("current_period_end")

    user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if not user:
        return

    # Update subscription status
    user.subscription_status = status

    # Handle active subscriptions
    if status == "active":
        user.subscription_tier = "pro"
    elif status in ("past_due", "unpaid"):
        # Keep pro access during grace period
        user.subscription_tier = "pro"
    elif status == "canceled":
        # Will be handled by subscription_deleted when period actually ends
        pass

    # Update period end (for grace period display)
    if current_period_end:
        user.tier_valid_until = datetime.utcfromtimestamp(current_period_end)

    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()


async def handle_subscription_deleted(data: dict, session: Session):
    """Handle subscription deletion - revert to free tier."""
    customer_id = data.get("customer")

    user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if not user:
        return

    # Subscription has ended - revert to free
    user.subscription_tier = "free"
    user.subscription_status = "canceled"
    user.tier_valid_until = None
    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()


async def handle_invoice_paid(data: dict, session: Session):
    """Handle successful invoice payment - ensure pro tier is active."""
    customer_id = data.get("customer")
    subscription_id = data.get("subscription")

    if not subscription_id:
        return  # Not a subscription invoice

    user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if not user:
        return

    user.subscription_tier = "pro"
    user.subscription_status = "active"
    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()


async def handle_payment_failed(data: dict, session: Session):
    """Handle failed payment - update status but keep pro during retry period."""
    customer_id = data.get("customer")
    subscription_id = data.get("subscription")

    if not subscription_id:
        return  # Not a subscription invoice

    user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
    if not user:
        return

    # Mark as past_due but keep pro access (Stripe will retry)
    user.subscription_status = "past_due"
    user.updated_at = datetime.utcnow()
    session.add(user)
    session.commit()
