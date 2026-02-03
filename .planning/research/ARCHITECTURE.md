# Architecture Patterns: v2.0 Monetization & Launch Readiness

**Domain:** Stripe payments, tier gating, landing page, and Product Hunt readiness for an existing CV builder
**Researched:** 2026-02-02
**Confidence:** HIGH (patterns verified against Stripe official docs, existing codebase analyzed directly, Railway docs consulted)

---

## Current Architecture (As-Built)

Before describing what changes, here is the actual architecture today, verified from source code:

```
+----------------------------------+         +-----------------------------------+
|   Next.js 16 Frontend            |         |   FastAPI 0.128 Backend            |
|   (Railway EU-West)              |         |   (Railway EU-West)                |
|                                  |  REST   |                                    |
|   - App Router (all "use client")|-------->|   - Auth (PyJWT, pwdlib/Argon2)    |
|   - TailwindCSS 4 + shadcn/ui   |<--------|   - CV CRUD (SQLModel + Pydantic)   |
|   - Zustand (not yet, useState)  |         |   - AI proxy (OpenAI GPT-4o-mini)  |
|   - localStorage auth tokens     |         |   - PDF gen (ReportLab)            |
|   - No API routes used           |         |   - DOCX gen (python-docx)         |
|   - output: "standalone"         |         |   - CV import (PDF/DOCX parsing)   |
|                                  |         |   - Alembic migrations             |
+----------------------------------+         +-----------------------------------+
           |                                              |
           | Direct CORS                                  |
           | (not proxied via Next.js)                     v
           |                                +----------------------------+
           |                                |   PostgreSQL 16+            |
           |                                |   (Railway)                 |
           |                                |                             |
           |                                |   - users (UUID PK)         |
           |                                |   - cvs (JSONB content)     |
           |                                +----------------------------+
           |
           v
    Browser localStorage
    (access_token, local CV backup)
```

**Key architectural facts from codebase inspection:**

| Aspect | Current State |
|--------|--------------|
| Auth | PyJWT with HS256, 7-day tokens, stored in localStorage |
| User model | `users` table: id (UUID), email, hashed_password, full_name, is_active, timestamps |
| CV model | `cvs` table: id (UUID), user_id FK, title, target_role, template_id, template_customization (JSON), content (JSON), section_order (JSON), section_meta (JSON), is_draft, timestamps |
| ORM | SQLModel (SQLAlchemy + Pydantic hybrid) |
| DB sessions | Synchronous `Session` via `get_session()` generator |
| Auth dependency | `get_current_user()` in `app/api/deps.py` -- returns `User` or raises 401 |
| API prefix | All routes under `/api` |
| Frontend API client | `apiClient<T>()` in `src/lib/api.ts` -- generic fetch wrapper with auth header injection |
| CORS | Direct cross-origin from frontend to FastAPI, not Next.js API route proxy |
| Migrations | Alembic with 3 migrations so far (001 initial, 002 section_meta, 003 template_customization) |

---

## Where Stripe Webhook Handling Lives

**Recommendation: FastAPI backend. Not Next.js API routes.**

**Confidence: HIGH**

### Rationale

1. **Architectural consistency.** The existing architecture routes ALL backend logic through FastAPI. Auth, CV CRUD, AI, export -- everything. Adding a Next.js API route for webhooks would create a second backend surface, breaking the single-backend pattern.

2. **Database access.** Webhook handlers must update subscription status in PostgreSQL. FastAPI already has SQLModel, Alembic, and the `get_session()` dependency. Next.js has no database connection and adding one would duplicate infrastructure.

3. **No Next.js API routes exist.** The frontend is entirely "use client" components with `output: "standalone"`. There are zero API routes. Introducing one just for Stripe would be architecturally inconsistent.

4. **Stripe's Python library is mature.** `stripe` v14.3.0 (Jan 2026) provides `stripe.Webhook.construct_event()` for signature verification, which integrates naturally with FastAPI's `Request` object.

5. **Webhook endpoint does not need auth.** Stripe webhooks are authenticated via signature verification, not JWT. This means the endpoint sits outside the `get_current_user()` dependency chain -- a new public route on the FastAPI app, similar to `/api/health`.

### Implementation Pattern

```python
# app/api/stripe_webhooks.py

import stripe
from fastapi import APIRouter, Request, HTTPException

router = APIRouter(prefix="/stripe", tags=["stripe"])

@router.post("/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()          # Raw bytes -- CRITICAL
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")

    # Dispatch to handlers
    match event["type"]:
        case "checkout.session.completed":
            handle_checkout_completed(event["data"]["object"])
        case "customer.subscription.updated":
            handle_subscription_updated(event["data"]["object"])
        case "customer.subscription.deleted":
            handle_subscription_deleted(event["data"]["object"])
        case "invoice.payment_failed":
            handle_payment_failed(event["data"]["object"])

    return {"status": "ok"}
```

**Critical implementation detail:** FastAPI must receive the raw bytes via `await request.body()`. Using a Pydantic model or `body: dict` parameter would parse the JSON and break Stripe's signature verification. This is the most common integration bug.

### Webhook Registration

Register the webhook route in `app/main.py` alongside existing routers:

```python
from app.api.stripe_webhooks import router as stripe_router

app.include_router(stripe_router, prefix=settings.API_PREFIX)
# Endpoint URL: https://api.thecvbuilder.com/api/stripe/webhook
```

---

## Tier Information Data Flow

**Stripe -> Webhook -> DB -> Backend Middleware -> JWT/API Response -> Frontend UI**

### Step-by-Step Flow

```
1. USER SUBSCRIBES
   Browser -> Stripe Checkout (hosted page) -> Payment succeeds

2. STRIPE NOTIFIES BACKEND
   Stripe -> POST /api/stripe/webhook (checkout.session.completed)

3. BACKEND UPDATES DB
   Webhook handler:
     - Looks up user by stripe_customer_id or email
     - Creates/updates subscription record
     - Sets user.tier = "pro", user.stripe_customer_id = "cus_xxx"

4. BACKEND ENFORCES ON EVERY REQUEST
   get_current_user() dependency (already runs on every authenticated endpoint):
     - Returns User object which now includes tier info
     - Individual endpoints check user.tier before allowing operations

5. FRONTEND READS TIER FROM /auth/me
   On login/refresh, frontend calls GET /api/auth/me
     - Response now includes { tier: "pro", tier_limits: {...} }
     - AuthContext stores tier info alongside user data

6. FRONTEND RENDERS CONDITIONALLY
   Components check auth context:
     - Free user: show upgrade prompts, hide Pro features
     - Pro user: unlock all features
```

### Sequence Diagram

```
User         Frontend        Stripe          FastAPI         PostgreSQL
 |              |               |               |               |
 |--click upgrade-->|           |               |               |
 |              |--create checkout session----->|               |
 |              |               |<--session_url-|               |
 |<--redirect to Stripe-------->|               |               |
 |--pays on Stripe UI--------->|               |               |
 |              |               |--webhook POST->|              |
 |              |               |               |--UPDATE user--|
 |              |               |               |<--ok----------|
 |              |               |<--200---------|               |
 |<--redirect to success_url---|               |               |
 |              |--GET /auth/me--------------->|               |
 |              |               |               |--SELECT user--|
 |              |<--{ tier: "pro" }------------|               |
 |              |--update UI--->|               |               |
```

---

## Database Schema Changes

### New Columns on `users` Table

**Recommendation: Add tier-related columns directly to the users table, plus a separate `subscriptions` table for Stripe sync.**

**Confidence: HIGH**

```sql
-- Migration: 004_add_subscription_fields.py

-- Quick-access tier info on users (denormalized for fast middleware checks)
ALTER TABLE users ADD COLUMN tier VARCHAR(20) NOT NULL DEFAULT 'free';
ALTER TABLE users ADD COLUMN stripe_customer_id VARCHAR(255) UNIQUE;
ALTER TABLE users ADD COLUMN tier_valid_until TIMESTAMPTZ;

-- Full subscription records (mirrors Stripe state)
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stripe_subscription_id VARCHAR(255) UNIQUE NOT NULL,
    stripe_customer_id VARCHAR(255) NOT NULL,
    plan_id VARCHAR(50) NOT NULL,           -- 'pro_monthly' or 'pro_yearly'
    status VARCHAR(50) NOT NULL,            -- 'active', 'past_due', 'canceled', 'trialing'
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    canceled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);
CREATE INDEX idx_subscriptions_stripe_customer_id ON subscriptions(stripe_customer_id);
```

### Why Two Places (users.tier + subscriptions table)?

**`users.tier`** -- Denormalized for performance. Every authenticated request already loads the User object via `get_current_user()`. Having `tier` directly on the User avoids a JOIN on every single API call. This is the column middleware checks.

**`subscriptions` table** -- Normalized Stripe state. Webhook handlers update this table with full Stripe data. A background sync or webhook handler then derives `users.tier` from the subscription status. This provides audit trail, handles edge cases (past_due, canceled-but-active-until-period-end), and enables future admin tools.

### Derivation Logic

```python
def derive_tier(subscription: Subscription | None) -> str:
    if subscription is None:
        return "free"
    if subscription.status in ("active", "trialing"):
        return "pro"
    if subscription.status == "past_due":
        return "pro"  # Grace period -- still allow access
    if subscription.status == "canceled" and subscription.current_period_end > now():
        return "pro"  # Canceled but paid through end of period
    return "free"
```

### Updated SQLModel Models

```python
# app/models/user.py -- additions
class User(SQLModel, table=True):
    # ... existing fields ...
    tier: str = Field(default="free", max_length=20)
    stripe_customer_id: str | None = Field(default=None, max_length=255, unique=True)
    tier_valid_until: datetime | None = Field(default=None)

# app/models/subscription.py -- new
class Subscription(SQLModel, table=True):
    __tablename__ = "subscriptions"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="users.id", index=True)
    stripe_subscription_id: str = Field(max_length=255, unique=True)
    stripe_customer_id: str = Field(max_length=255)
    plan_id: str = Field(max_length=50)
    status: str = Field(max_length=50)
    current_period_start: datetime | None = None
    current_period_end: datetime | None = None
    cancel_at_period_end: bool = Field(default=False)
    canceled_at: datetime | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
```

---

## Tier Checking: Where Feature Gating Happens

### Backend: Authoritative Enforcement (REQUIRED)

**The backend is the source of truth. Frontend gating is for UX only, never for security.**

#### Pattern 1: Extend `get_current_user` (No New Middleware Needed)

The existing `get_current_user()` dependency already loads the full User object on every authenticated request. Since `tier` is now a column on the User model, every endpoint already has access to tier info.

```python
# app/api/deps.py -- no changes needed to get_current_user()
# The User object returned already includes user.tier

# For endpoints that need Pro tier:
def require_pro(user: User = Depends(get_current_user)) -> User:
    if user.tier != "pro":
        raise HTTPException(
            status_code=403,
            detail="Pro subscription required",
            headers={"X-Upgrade-Required": "true"}
        )
    return user
```

#### Pattern 2: Limit-Based Gating (for CV count, template access)

```python
# app/api/deps.py

TIER_LIMITS = {
    "free": {
        "max_cvs": 1,
        "allowed_templates": ["corporate-classic", "technical-minimal", "creative-bold"],
        "export_formats": ["pdf"],
        "ai_enabled": False,
    },
    "pro": {
        "max_cvs": 999,  # effectively unlimited
        "allowed_templates": "__all__",
        "export_formats": ["pdf", "docx"],
        "ai_enabled": True,
    },
}

def get_tier_limits(user: User = Depends(get_current_user)) -> dict:
    return TIER_LIMITS.get(user.tier, TIER_LIMITS["free"])
```

#### Where Backend Gating Applies

| Feature | Free | Pro | Enforcement Point |
|---------|------|-----|-------------------|
| CV count | 1 | Unlimited | `POST /api/cvs` -- check count before creating |
| Templates | 3 basic | All | `PUT /api/cvs/{id}` -- validate template_id against tier |
| PDF export | Yes | Yes | No gating needed |
| DOCX export | No | Yes | `POST /api/cvs/{id}/export/docx` -- check tier |
| AI bullet improve | No | Yes | `POST /api/ai/improve-bullet` -- check tier |
| AI JD analysis | No | Yes | `POST /api/ai/analyze-jd` -- check tier |
| AI gap framing | No | Yes | `POST /api/ai/suggest-gap-framing` -- check tier |
| CV import | No | Yes | `POST /api/ai/parse-cv/*` -- check tier |

#### Concrete Example: CV Count Gating

```python
# In app/api/cvs.py -- modify create_cv endpoint

@router.post("", response_model=CVResponse, status_code=201)
def create_cv(
    body: CVCreateRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    limits = TIER_LIMITS[current_user.tier]

    # Check CV count limit
    cv_count = session.exec(
        select(func.count(CV.id)).where(CV.user_id == current_user.id)
    ).one()

    if cv_count >= limits["max_cvs"]:
        raise HTTPException(
            status_code=403,
            detail=f"Free plan allows {limits['max_cvs']} CV. Upgrade to Pro for unlimited CVs.",
            headers={"X-Upgrade-Required": "true"}
        )

    # ... existing creation logic ...
```

### Frontend: UX Mirroring (INFORMATIONAL ONLY)

The frontend mirrors tier info for UX purposes: showing/hiding upgrade prompts, disabling buttons, showing lock icons. It does NOT enforce limits -- the backend does.

#### Extend AuthContext with Tier

```typescript
// src/lib/auth.tsx -- extend UserResponse
export interface UserResponse {
  id: string;
  email: string;
  full_name: string | null;
  tier: string;              // "free" | "pro"
  tier_valid_until: string | null;
  created_at: string;
}

// In AuthProvider, user object now includes tier info
// No additional API call needed -- /auth/me already returns the User
```

#### Extend /auth/me Response

```python
# app/api/auth.py -- extend UserResponse
class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str | None
    tier: str                          # "free" or "pro"
    tier_valid_until: datetime | None
    created_at: datetime
```

#### Frontend Gating Hooks

```typescript
// src/hooks/use-tier.ts
export function useTier() {
  const { user } = useAuth();
  const tier = user?.tier ?? "free";
  const isPro = tier === "pro";

  return {
    tier,
    isPro,
    canCreateCV: (currentCount: number) => isPro || currentCount < 1,
    canUseAI: isPro,
    canExportDOCX: isPro,
    isTemplateAvailable: (templateId: string) =>
      isPro || FREE_TEMPLATES.includes(templateId),
  };
}
```

---

## Landing Page Architecture

**Recommendation: Same Next.js app, using route groups.**

**Confidence: HIGH**

### Why Same App

1. **Solo developer.** Maintaining two deployments, two CI pipelines, and two codebases for a landing page and app is unnecessary overhead.

2. **Shared dependencies.** The landing page needs shadcn/ui components, TailwindCSS 4 styles, and the same design tokens. Keeping it in the same app avoids duplication.

3. **Seamless navigation.** User clicks "Get Started" on landing page and arrives at `/register` instantly -- no cross-origin redirect, no domain switch, no latency.

4. **Next.js App Router supports this natively.** Route groups `(marketing)` and `(app)` can have different layouts with zero URL impact.

5. **SEO capability.** The landing page can be a Server Component (static/SSG) for fast load and SEO, while the app pages remain "use client" interactive pages. The App Router supports this mixed model naturally.

### Route Group Structure

```
src/app/
  (marketing)/              # Public pages -- NO auth required
    layout.tsx              # Marketing layout (header with CTA, footer)
    page.tsx                # Landing page (the "/" route)
    pricing/
      page.tsx              # Pricing page
  (app)/                    # Authenticated pages -- auth required
    layout.tsx              # App layout (minimal chrome, no marketing footer)
    dashboard/
      page.tsx              # Dashboard (existing)
    builder/
      [cvId]/
        page.tsx            # Builder (existing)
    settings/
      page.tsx              # Subscription management (new)
  login/
    page.tsx                # Login (outside both groups -- standalone layout)
  register/
    page.tsx                # Register (outside both groups -- standalone layout)
  layout.tsx                # Root layout (AuthProvider wraps everything)
```

### What Changes from Current Structure

| Current | New | Change Type |
|---------|-----|-------------|
| `src/app/page.tsx` (health check page) | `src/app/(marketing)/page.tsx` (landing page) | **Replace** -- current page.tsx is a dev health check, not a real landing page |
| `src/app/dashboard/page.tsx` | `src/app/(app)/dashboard/page.tsx` | **Move** into (app) route group |
| `src/app/builder/[cvId]/page.tsx` | `src/app/(app)/builder/[cvId]/page.tsx` | **Move** into (app) route group |
| N/A | `src/app/(marketing)/pricing/page.tsx` | **New** |
| N/A | `src/app/(app)/settings/page.tsx` | **New** -- subscription management |

### Landing Page: Server Component for Performance

The landing page should be a React Server Component (NOT "use client") for:
- Zero JavaScript bundle for the hero section
- Instant paint, no loading spinners
- SEO-friendly: full HTML in initial response
- Fast LCP for Product Hunt traffic

```typescript
// src/app/(marketing)/page.tsx
// NOTE: No "use client" directive -- this is a Server Component

export const metadata = {
  title: "TheCVbuilder - ATS-Optimized CVs That Get You Interviews",
  description: "Create professional CVs that pass ATS filters. AI-assisted, not AI-overwritten.",
};

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <SocialProof />
      <FeatureShowcase />
      <PricingSection />
      <CTASection />
    </>
  );
}
```

---

## Stripe Checkout Integration Flow

### Creating a Checkout Session

```
Frontend                    FastAPI                     Stripe
   |                          |                          |
   |--POST /api/stripe/       |                          |
   |  create-checkout-session->|                          |
   |                          |--stripe.checkout.         |
   |                          |  Session.create()-------->|
   |                          |<--session (with url)------|
   |<--{ checkout_url }-------|                          |
   |                          |                          |
   |--window.location.href = checkout_url--------------->|
   |                          |                          |
   (User completes payment on Stripe's hosted page)      |
   |                          |                          |
   |<--redirect to success_url|                          |
   |                          |<--webhook POST-----------|
   |                          |--update DB               |
```

### Backend Endpoints for Stripe

```python
# app/api/stripe.py (new file)

router = APIRouter(prefix="/stripe", tags=["stripe"])

@router.post("/create-checkout-session")
def create_checkout_session(
    body: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    """Create a Stripe Checkout session for subscription."""
    # Ensure user has a Stripe customer ID
    if not current_user.stripe_customer_id:
        customer = stripe.Customer.create(
            email=current_user.email,
            metadata={"user_id": str(current_user.id)},
        )
        current_user.stripe_customer_id = customer.id
        session.add(current_user)
        session.commit()

    checkout_session = stripe.checkout.Session.create(
        customer=current_user.stripe_customer_id,
        mode="subscription",
        line_items=[{"price": body.price_id, "quantity": 1}],
        success_url=f"{settings.FRONTEND_URL}/dashboard?upgraded=true",
        cancel_url=f"{settings.FRONTEND_URL}/pricing",
        metadata={"user_id": str(current_user.id)},
    )

    return {"checkout_url": checkout_session.url}


@router.post("/create-portal-session")
def create_portal_session(
    current_user: User = Depends(get_current_user),
):
    """Create a Stripe Customer Portal session for subscription management."""
    if not current_user.stripe_customer_id:
        raise HTTPException(status_code=400, detail="No subscription found")

    portal_session = stripe.billing_portal.Session.create(
        customer=current_user.stripe_customer_id,
        return_url=f"{settings.FRONTEND_URL}/settings",
    )

    return {"portal_url": portal_session.url}
```

### Why Stripe Hosted Checkout (Not Embedded)

1. **PCI compliance.** Stripe Checkout handles all card data. No PCI burden on the application.
2. **Less frontend code.** No Stripe Elements integration, no card form, no error handling.
3. **Stripe handles SCA/3DS.** Payment authentication is automatic.
4. **Conversion-optimized.** Stripe continuously A/B tests their checkout page.
5. **Minimal effort.** The backend creates a session URL, the frontend redirects to it.

### Why Stripe Customer Portal (Not Custom UI)

For managing subscriptions (cancel, upgrade, update payment method), use Stripe's hosted Customer Portal instead of building custom UI:

1. **Dramatically less code.** Stripe handles the entire subscription management UI.
2. **PCI-safe.** Payment method updates happen on Stripe's page.
3. **Always up-to-date.** Stripe maintains the portal -- no maintenance burden.
4. **Industry standard.** Most SaaS products use the portal for self-service.
5. **One endpoint.** Create a portal session, redirect the user. Done.

---

## Configuration Changes

### New Environment Variables

```bash
# .env additions
STRIPE_SECRET_KEY=sk_test_...        # Stripe secret key (NEVER expose to frontend)
STRIPE_PUBLISHABLE_KEY=pk_test_...   # Stripe publishable key (safe for frontend)
STRIPE_WEBHOOK_SECRET=whsec_...      # Webhook signing secret
STRIPE_PRICE_MONTHLY=price_xxx       # Price ID for $9/mo plan
STRIPE_PRICE_YEARLY=price_xxx        # Price ID for $69/yr plan
FRONTEND_URL=https://thecvbuilder.com  # For Stripe redirect URLs
```

### Settings Model Update

```python
# app/core/config.py -- additions
class Settings(BaseSettings):
    # ... existing ...
    STRIPE_SECRET_KEY: str = ""
    STRIPE_PUBLISHABLE_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    STRIPE_PRICE_MONTHLY: str = ""
    STRIPE_PRICE_YEARLY: str = ""
    FRONTEND_URL: str = "http://localhost:3000"
```

### Stripe Initialization

```python
# In app/main.py lifespan or a dedicated init
import stripe
stripe.api_key = settings.STRIPE_SECRET_KEY
```

---

## Essential Webhook Events

Handle these six events for a complete subscription lifecycle:

| Event | When | Action |
|-------|------|--------|
| `checkout.session.completed` | User completes Stripe Checkout | Create subscription record, set user.tier = "pro" |
| `customer.subscription.updated` | Plan change, status change, renewal | Update subscription record and user.tier |
| `customer.subscription.deleted` | Subscription fully ended | Set user.tier = "free", update subscription status |
| `invoice.payment_succeeded` | Recurring payment succeeds | Update current_period_end, confirm tier active |
| `invoice.payment_failed` | Recurring payment fails | Set subscription status to "past_due", optionally notify user |
| `customer.subscription.trial_will_end` | 3 days before trial ends | Optional: send email reminder (future enhancement) |

### Idempotency

Store processed webhook event IDs to prevent double-processing:

```python
# Simple approach: check-before-process
# Or add a webhook_events table:

class WebhookEvent(SQLModel, table=True):
    __tablename__ = "webhook_events"

    id: str = Field(primary_key=True)  # Stripe event ID (evt_xxx)
    type: str = Field(max_length=100)
    processed_at: datetime = Field(default_factory=datetime.utcnow)
```

---

## Product Hunt Traffic Readiness

### Railway-Specific Preparation

**Confidence: HIGH (verified against Railway documentation)**

| Action | When | How |
|--------|------|-----|
| Disable App Sleeping | Before launch | Railway dashboard -> Service settings -> Disable sleep |
| Set replica count to 2-4 | Launch day morning | Railway dashboard -> Service -> Scaling -> Replicas |
| Verify vertical autoscaling | Before launch | Enabled by default on Railway Pro plan |
| Monitor real-time | During launch | Railway observability dashboard |
| Scale back down | 48 hours after launch | Reduce replicas to 1 |

### What Actually Needs to Scale

```
Traffic pattern during Product Hunt launch:

Landing page (/) --> Heaviest traffic (1000s of visitors)
  - Served by Next.js -- mostly static HTML (Server Component)
  - Fast: no DB queries, no API calls
  - Strategy: Railway horizontal scaling + static rendering

Register (/register) --> Medium traffic (10-20% of visitors convert)
  - Hits FastAPI POST /api/auth/register
  - Strategy: FastAPI handles concurrent requests well

Dashboard/Builder --> Light traffic (5% of visitors build a CV)
  - Strategy: Normal load, no special handling needed
```

### Key Optimization: Landing Page as Static

If the landing page is a Next.js Server Component with no dynamic data, it can be cached at the CDN level or pre-rendered. This means thousands of Product Hunt visitors hit the CDN, not the Next.js server.

```typescript
// src/app/(marketing)/page.tsx
export const dynamic = "force-static";  // Pre-render at build time
export const revalidate = 3600;         // Revalidate every hour
```

### Database Connection Pool

For traffic spikes, the PostgreSQL connection pool may need tuning:

```python
# app/core/database.py -- consider for launch day
engine = create_engine(
    str(settings.DATABASE_URL),
    echo=False,
    pool_size=10,           # Default is 5
    max_overflow=20,        # Allow burst connections
    pool_timeout=30,
    pool_recycle=1800,      # Recycle connections every 30 min
)
```

### Railway Costs During Spike

Railway Pro plan charges per resource usage. During a Product Hunt spike:
- 2-4 replicas of FastAPI for ~48 hours: approximately $10-20 extra
- Vertical autoscaling of Next.js: approximately $5-10 extra
- Total launch day overhead: under $50

This is well within the $200/month budget constraint.

---

## New Components (Full Inventory)

### Backend -- New Files

| File | Purpose | Depends On |
|------|---------|------------|
| `app/api/stripe.py` | Checkout session + portal session endpoints | `stripe` library, User model |
| `app/api/stripe_webhooks.py` | Webhook handler (public, no auth) | `stripe` library, Subscription model |
| `app/models/subscription.py` | Subscription SQLModel | User model |
| `app/services/tier_service.py` | Tier derivation logic, limits config | Subscription model |
| `alembic/versions/004_add_subscriptions.py` | DB migration | Existing schema |

### Backend -- Modified Files

| File | Change |
|------|--------|
| `app/models/user.py` | Add `tier`, `stripe_customer_id`, `tier_valid_until` columns |
| `app/core/config.py` | Add Stripe env vars, FRONTEND_URL |
| `app/main.py` | Register stripe routers, initialize stripe.api_key |
| `app/api/auth.py` | Extend UserResponse with tier fields |
| `app/api/cvs.py` | Add CV count check on create |
| `app/api/ai.py` | Add tier check on all AI endpoints |
| `app/api/export.py` | Add tier check on DOCX export |
| `app/api/deps.py` | Add `require_pro()` dependency, `get_tier_limits()` |

### Frontend -- New Files

| File | Purpose |
|------|---------|
| `src/app/(marketing)/layout.tsx` | Marketing layout (header + footer) |
| `src/app/(marketing)/page.tsx` | Landing page (Server Component) |
| `src/app/(marketing)/pricing/page.tsx` | Pricing page |
| `src/app/(app)/layout.tsx` | App layout (minimal chrome) |
| `src/app/(app)/settings/page.tsx` | Subscription management page |
| `src/hooks/use-tier.ts` | Tier checking hook |
| `src/components/marketing/hero-section.tsx` | Landing page hero |
| `src/components/marketing/pricing-section.tsx` | Pricing cards |
| `src/components/upgrade-prompt.tsx` | Reusable upgrade prompt component |

### Frontend -- Modified Files

| File | Change |
|------|--------|
| `src/lib/api.ts` | Add Stripe session creation API functions |
| `src/lib/auth.tsx` | Extend UserResponse type with tier fields |
| `src/app/dashboard/page.tsx` | Move to `(app)/` group, add upgrade prompts |
| `src/app/builder/[cvId]/page.tsx` | Move to `(app)/` group, add tier gating UI |
| `src/components/builder/export-menu.tsx` | Gate DOCX behind Pro |
| `src/components/builder/bullet-improver.tsx` | Gate AI behind Pro |
| Various builder components | Show upgrade prompts for gated features |

---

## Suggested Build Order (Based on Dependencies)

### Critical Path

```
1. DB schema changes (subscriptions table, user.tier column)
   |
   v
2. Stripe webhook handler + subscription service
   |
   v
3. Stripe checkout session endpoint + customer creation
   |
   v
4. Backend tier gating middleware (require_pro, tier limits)
   |
   v
5. Frontend tier context (extend auth, use-tier hook)
   |
   v
6. Frontend upgrade prompts (gating UI across builder)
   |
   v
7. Landing page + pricing page
   |
   v
8. Route group restructure + settings page
```

### Why This Order

1. **Schema first** -- Everything depends on `users.tier` and the `subscriptions` table existing.
2. **Webhooks before checkout** -- You must be able to receive payment confirmations before sending users to pay. Otherwise, payments succeed but tier never updates.
3. **Backend gating before frontend gating** -- Security must exist before UI reflects it. A user could bypass frontend gating via API calls.
4. **Landing page last** -- It is the most independent piece. It does not depend on Stripe integration working. It can be built in parallel with later steps.

### Parallelizable Work

| Can Run in Parallel | Reason |
|---------------------|--------|
| Landing page design + Backend Stripe work | Landing page is static, no backend dependency |
| New templates + Tier gating | Templates are content, gating is logic |
| Settings page UI + Webhook testing | Different concerns, no dependency |

---

## Anti-Patterns to Avoid

### 1. Putting Stripe Secret Key in Frontend

**Never.** The `STRIPE_SECRET_KEY` must only exist in the FastAPI backend. The frontend only needs `STRIPE_PUBLISHABLE_KEY` (prefixed with `pk_`), and even that is only needed if using Stripe Elements (which we are not -- we use hosted Checkout).

### 2. Trusting Frontend for Tier Enforcement

Frontend tier checks are for UX (hiding buttons, showing upgrade prompts). A determined user can bypass frontend checks by calling the API directly. **All limits must be enforced server-side.**

### 3. Polling Stripe API Instead of Using Webhooks

Do not have the frontend poll the backend to check "did payment succeed?" after checkout redirect. The webhook is the authoritative signal. The success_url redirect can be spoofed or interrupted. Handle `checkout.session.completed` in the webhook to confirm payment.

### 4. Storing Full Stripe Objects as JSONB

While tempting for simplicity, storing raw Stripe JSON blobs makes querying difficult and schema evolution painful. Store the specific fields you need in typed columns.

### 5. Separate Database for Subscriptions

Do not create a separate database or service for subscription management. The subscription state needs to be queryable alongside user data (JOINs, tier checks). Keep it in the same PostgreSQL instance.

### 6. Building Custom Subscription Management UI

Do not build a custom "manage subscription" page with cancel/upgrade/payment-update flows. Use Stripe's Customer Portal. It handles all edge cases (SCA, 3DS, dunning, cancellation flows) and requires only one API call to create a portal session.

### 7. Not Handling Webhook Replay/Idempotency

Stripe may send the same webhook event multiple times (retries). Without idempotency checks, you could create duplicate subscription records or send duplicate emails. Track processed event IDs.

---

## Security Considerations

### Webhook Endpoint Security

- **Signature verification** via `stripe.Webhook.construct_event()` -- rejects forged webhooks
- **No JWT auth** on webhook endpoint -- it uses Stripe's own signature scheme
- **Raw body parsing** -- must use `await request.body()`, not Pydantic model parsing
- **Event ID tracking** -- prevents replay attacks and duplicate processing

### Stripe Key Management

- `STRIPE_SECRET_KEY`: Backend only, Railway env vars, never in git
- `STRIPE_PUBLISHABLE_KEY`: Can be exposed to frontend if needed (pk_* prefix)
- `STRIPE_WEBHOOK_SECRET`: Backend only, per-endpoint, generated by Stripe dashboard

### Token/Session Security (Existing + New)

- JWT tokens continue to work as-is (7-day expiry, localStorage)
- Tier info is embedded in the User object returned by `/auth/me`
- No tier info in the JWT payload (avoids stale tier claims)
- Tier is always read fresh from the database via `get_current_user()`

---

## Sources

- [Stripe Official: Using webhooks with subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks) -- HIGH confidence
- [Stripe Official: Customer Portal](https://docs.stripe.com/customer-management) -- HIGH confidence
- [Stripe Official: Webhook signature verification](https://docs.stripe.com/webhooks/signature) -- HIGH confidence
- [FastSaaS: FastAPI Stripe Integration Tutorial (2025)](https://www.fast-saas.com/blog/fastapi-stripe-integration/) -- MEDIUM confidence
- [Medium: Stripe Subscriptions with Next.js and FastAPI](https://medium.com/@ojasskapre/implementing-stripe-subscriptions-with-supabase-next-js-and-fastapi-666e1aada1b5) -- MEDIUM confidence
- [Medium: Building a Payment Backend with FastAPI and Stripe](https://medium.com/@abdulikram/building-a-payment-backend-with-fastapi-stripe-checkout-and-webhooks-08dc15a32010) -- MEDIUM confidence
- [MakerKit: Benefits of single codebase for SaaS marketing and product pages](https://makerkit.dev/blog/saas/benefits-single-codebase-app-and-marketing-site) -- MEDIUM confidence
- [Railway Docs: Scaling](https://docs.railway.com/reference/scaling) -- HIGH confidence
- [Railway Blog: Scaling a SaaS Application](https://blog.railway.com/p/scaling-a-saas-application) -- HIGH confidence
- [Big Binary: Designing database for Stripe subscription](https://www.bigbinary.com/books/handling-stripe-subscriptions/designing-database-for-subscription) -- MEDIUM confidence
- [Axel Larsson: Database model for SaaS subscriptions in Postgres](https://axellarsson.com/blog/modeling-saas-subscriptions-in-postgres/) -- MEDIUM confidence
- [Stripe PyPI: v14.3.0](https://pypi.org/project/stripe/) -- HIGH confidence (version verified)
- [Orb: Feature gating in SaaS](https://www.withorb.com/blog/feature-gating) -- MEDIUM confidence
- [Indie Hackers: Separate marketing site discussion](https://www.indiehackers.com/post/separate-marketing-site-do-you-do-it-3cb4e41ca0) -- LOW confidence (community opinions)
