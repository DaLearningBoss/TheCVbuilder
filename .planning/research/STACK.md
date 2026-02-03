# Technology Stack: v2.0 Monetization & Launch Readiness

**Project:** TheCVbuilder
**Milestone:** v2.0 -- Stripe payments, tier gating, landing page, Product Hunt launch
**Researched:** 2026-02-02
**Research Mode:** Ecosystem (stack dimension, additions only)
**Overall Confidence:** HIGH

---

## Scope

This document covers ONLY the stack additions needed for v2.0. The existing stack (Next.js 16, React 19.2, FastAPI 0.128, PostgreSQL 16+, TailwindCSS 4, shadcn/ui, ReportLab, python-docx, OpenAI, Zustand, Railway, PyJWT, pwdlib, Alembic) is already established and not re-evaluated here.

**New capabilities required:**
1. Stripe Checkout + subscription management
2. Free vs Pro tier gating (backend + frontend)
3. ATS-focused landing page with animations
4. Product Hunt launch readiness (SEO, OG images, analytics)

---

## 1. Stripe Payments (Backend)

### stripe (Python SDK)

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| stripe | >=14.3.0 | Stripe API client for Python | HIGH |

**Why:** The official Stripe Python SDK. v14.3.0 is the current stable release (Jan 28, 2026). Supports the latest Stripe API version `2026-01-28.clover`. Provides `stripe.checkout.Session.create()` for Checkout, `stripe.Webhook.construct_event()` for webhook signature verification, and `stripe.billing_portal.Session.create()` for the customer portal. Has native async support via `httpx` when installed with `pip install stripe[async]`.

**Integration with existing stack:** Add to `pyproject.toml` dependencies. Configuration goes in `app/core/config.py` as new `Settings` fields: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY`. Webhook endpoint uses raw `request.body()` (not parsed JSON) for signature verification -- this is a critical detail that FastAPI handles cleanly via `Request` object.

**What it replaces:** Nothing. New capability.

**Installation:**
```toml
# pyproject.toml
"stripe>=14.3.0",
```

### Architecture: Stripe Checkout + Customer Portal (not custom payment forms)

**Recommendation: Use Stripe-hosted Checkout + Stripe Customer Portal. Do NOT build custom payment forms.**

Rationale:
- **Stripe Checkout** is a Stripe-hosted payment page. You redirect users there; Stripe handles card input, validation, SCA/3DS, and PCI compliance. You never touch card data. This eliminates PCI compliance scope entirely.
- **Stripe Customer Portal** is a Stripe-hosted page where users manage their subscription (upgrade, downgrade, cancel, update payment method). You create a portal session via API and redirect. Zero custom UI needed for subscription management.
- For a two-plan product ($9/mo, $69/yr), building custom payment forms or subscription management UI is pure overhead. Stripe Checkout + Customer Portal handles this end-to-end.

**The flow:**
1. User clicks "Upgrade to Pro" on your site
2. Backend creates a Stripe Checkout Session with the appropriate Price ID
3. Frontend redirects to Stripe's hosted checkout page
4. User pays on Stripe's page
5. Stripe sends `checkout.session.completed` webhook to your backend
6. Backend updates user's `subscription_tier` to "pro" in PostgreSQL
7. For subscription management: backend creates a Customer Portal session, frontend redirects there

**Webhook events to handle:**
- `checkout.session.completed` -- Initial payment succeeded
- `customer.subscription.updated` -- Plan change, renewal
- `customer.subscription.deleted` -- Cancellation effective
- `invoice.payment_failed` -- Payment retry failed

---

## 2. Stripe Integration (Frontend)

### @stripe/stripe-js

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| @stripe/stripe-js | >=8.6.0 | Stripe.js loader for frontend | HIGH |

**Why:** The official package for loading Stripe.js in JavaScript/TypeScript projects. v8.6.1 is current (Jan 2026). Provides `loadStripe()` which loads the Stripe.js library from Stripe's CDN (required for PCI compliance -- you cannot bundle or self-host Stripe.js). Includes TypeScript type definitions for the Stripe API.

**How it is used in this project:** Minimally. Since we use Stripe-hosted Checkout (redirect flow), the frontend only needs `loadStripe()` to get a Stripe instance for calling `stripe.redirectToCheckout({ sessionId })`. Alternatively, the backend can return the Checkout Session URL directly and the frontend does a simple `window.location.href = url` redirect -- in which case `@stripe/stripe-js` is not even strictly required. However, installing it provides TypeScript types and future flexibility (e.g., if we ever add Stripe Elements).

**Recommendation:** Install it but use the redirect approach. Load Stripe lazily using `import { loadStripe } from '@stripe/stripe-js/pure'` (the `/pure` import avoids loading Stripe.js as a side effect on every page).

**What NOT to install:**
- `@stripe/react-stripe-js` -- React components for Stripe Elements (custom payment forms). NOT needed since we use Stripe-hosted Checkout. Adding this would suggest building custom forms, which is wrong for our use case.
- `stripe` (Node.js server SDK) -- We handle all Stripe API calls in the FastAPI backend, not in Next.js Server Actions or API routes. The backend already has the Python SDK. Adding a Node.js Stripe SDK would create two payment backends, which is an anti-pattern.

**Installation:**
```bash
npm install @stripe/stripe-js
```

**Environment variable (frontend):**
```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

---

## 3. Tier Gating (Backend)

### No new libraries required -- use FastAPI's dependency injection

**Recommendation:** Build tier gating as FastAPI `Depends()` functions. No third-party library needed.

**Pattern:**
```python
# app/api/deps.py -- extend existing file

def get_current_user_with_tier(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> User:
    """Returns user with subscription info loaded."""
    # User model already has tier info after DB schema update
    return user

def require_pro(
    user: User = Depends(get_current_user_with_tier),
) -> User:
    """Dependency that rejects free-tier users."""
    if user.subscription_tier != "pro":
        raise HTTPException(
            status_code=403,
            detail="Pro subscription required",
            headers={"X-Upgrade-Required": "true"},
        )
    return user
```

**How this integrates with existing code:**
- The existing `get_current_user` dependency in `app/api/deps.py` already extracts the user from JWT. Tier checking layers on top via dependency chaining.
- Pro-only endpoints use `user: User = Depends(require_pro)` instead of `user: User = Depends(get_current_user)`.
- Free-tier limit checks (e.g., max 1 CV for free users) use a similar pattern: a dependency that counts the user's CVs and raises 403 if limit exceeded.

**Database changes needed:**
- Add `subscription_tier: str` (default "free"), `stripe_customer_id: str | None`, `stripe_subscription_id: str | None`, and `subscription_expires_at: datetime | None` columns to the `users` table via Alembic migration.
- The `subscription_tier` field is the source of truth for gating. Updated by webhook handlers, not by frontend.

### Frontend tier gating: custom hook + existing auth context

No new library needed. Extend the existing `AuthProvider` / auth context to include `subscription_tier` from the `/api/auth/me` endpoint response. Create a `useSubscription()` hook that reads tier state and provides:
- `tier: "free" | "pro"`
- `isPro: boolean`
- `limits: { maxCVs: number, ... }`
- `showUpgradePrompt(feature: string): void`

Upgrade prompts are UI components (shadcn/ui Dialog or Sheet) that appear when free users try Pro features. These use the existing component library -- no animation or modal library needed beyond what is already installed.

---

## 4. Landing Page

### motion (Animation)

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| motion | >=12.26.0 | Landing page animations | HIGH |

**Why:** Motion (formerly Framer Motion) is the dominant React animation library with 12M+ monthly npm downloads and 30.6K GitHub stars. It provides declarative, component-based animations ideal for landing pages: scroll-triggered reveals, hover effects, staggered entry animations. Pairs naturally with TailwindCSS and shadcn/ui. The `motion` package is the current name after the rebrand from `framer-motion`; same library, same API, same maintainer.

**Why not alternatives:**
- `tw-animate-css` (already installed) -- Good for simple CSS animations but cannot do scroll-triggered, spring physics, or orchestrated sequences needed for a compelling landing page.
- GSAP -- Now free for commercial/SaaS use (since May 2025 after Webflow acquisition), but it uses an imperative API that does not fit React's declarative model. Motion's `<motion.div>` components integrate naturally with JSX. GSAP would require refs + useEffect for every animation, which is more code and harder to maintain in a React codebase.
- CSS-only animations -- Possible but tedious for scroll-triggered effects and staggered reveals. Motion provides these with 2-3 lines of declarative JSX.

**Bundle impact:** The `motion/react` import is tree-shakable. A typical landing page import (motion components + scroll triggers) adds approximately 17KB gzipped. Acceptable for a landing page that is not on the critical path of the app.

**Usage scope:** Landing page ONLY. Do not introduce motion into the builder UI -- the existing tw-animate-css and CSS transitions are sufficient there. Keep the animation library contained to marketing pages.

**Installation:**
```bash
npm install motion
```

**Import pattern (use the new package name):**
```tsx
import { motion, useInView } from "motion/react"
```

### Additional shadcn/ui components

The landing page will need several shadcn/ui components not yet installed. These are not npm dependencies -- they are copied into the project via the CLI:

```bash
npx shadcn@latest add badge
npx shadcn@latest add separator
npx shadcn@latest add tabs        # for monthly/yearly pricing toggle
npx shadcn@latest add dialog      # for upgrade prompts
npx shadcn@latest add accordion   # for FAQ section
npx shadcn@latest add sheet       # for mobile navigation
npx shadcn@latest add switch      # for pricing period toggle
```

These use the existing Radix UI primitives and TailwindCSS setup. Zero new dependencies added to `package.json`.

### Static CV hero mockup

**No new library needed.** The landing page hero section should show a polished CV rendered using the existing template system's HTML/CSS output (the `CVRenderer` component already exists). Render a sample CV with dummy data, capture it as a static image (PNG/WebP) during build, or render it inline as a styled HTML component. Using the existing `CVRenderer` with sample data is the simplest approach and guarantees the hero mockup always matches the actual product output.

For the static image approach, the project already has `sharp` installed (Next.js image optimization). Use it to optimize the hero image at build time.

---

## 5. SEO & Open Graph Images

### Next.js built-in Metadata API (no new library)

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| Next.js Metadata API | built-in (16.x) | SEO meta tags, OG tags | HIGH |

**Why:** Next.js 16 has a mature, built-in Metadata API. Export a `metadata` object or `generateMetadata` function from any `layout.tsx` or `page.tsx`. Handles `<title>`, `<meta>`, Open Graph tags, Twitter Cards, canonical URLs, and structured data. No third-party SEO library needed.

**What to implement:**
- Root `layout.tsx`: Base metadata with `metadataBase`, default OG image, site name, Twitter handle
- Landing page `page.tsx`: Specific title, description, OG tags optimized for Product Hunt sharing
- `robots.ts`: Sitemap reference, crawl rules (allow landing page, block builder/dashboard)
- `sitemap.ts`: Built-in Next.js sitemap generation for public pages only

**OG Image generation:**

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| next/og (ImageResponse) | built-in (16.x) | Dynamic OG image generation | HIGH |

Next.js includes `ImageResponse` from `next/og` (internally uses `@vercel/og` + Satori). Create an `opengraph-image.tsx` file in the app directory or an API route that generates OG images dynamically using JSX. Renders to PNG without a browser. Supports custom fonts, flexbox layout, and images.

**Recommendation:** Create a static OG image for the landing page (designed in Figma, exported as 1200x630 PNG) rather than generating dynamically. The landing page content is static, so dynamic generation adds complexity without benefit. Save dynamic OG generation for potential future use (e.g., shared CV preview links).

**What NOT to install:**
- `next-seo` -- Redundant. The built-in Metadata API covers everything `next-seo` does. Adding it alongside the built-in API creates confusion about which system controls what.
- `next-sitemap` -- Overkill for a site with 3-5 public pages. The built-in `sitemap.ts` convention handles this with zero dependencies.

---

## 6. Analytics

### @next/third-parties (Google Analytics)

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| @next/third-parties | >=16.1.0 | Google Analytics 4 integration | HIGH |

**Why:** The official Next.js package for optimized third-party script loading. The `GoogleAnalytics` component loads GA4 after hydration (no render blocking), auto-tracks pageviews on client-side navigation, and provides `sendGAEvent()` for custom events. v16.1.2 is current. Endorsed by the Chrome team as reducing TBT (Total Blocking Time) versus manually loading analytics scripts.

**Why GA4 over alternatives for launch:**
- **PostHog** (1M free events/mo, product analytics, session replay) -- Excellent tool, but overkill for launch. Adds significant bundle weight and setup complexity. Consider post-launch when user behavior analysis becomes valuable.
- **Plausible** ($9/mo, privacy-focused) -- Clean and simple but costs money and provides no conversion funnel tracking needed for measuring PH launch success.
- **GA4** (free, unlimited) -- Free, provides conversion tracking (Stripe purchase events), traffic source attribution (critical for measuring PH launch impact), and real-time dashboard for launch day monitoring. The right tool for launch-phase analytics.

**Post-launch recommendation:** Add PostHog after launch for product analytics (feature usage, funnels, retention). GA4 handles traffic/acquisition analytics; PostHog handles product behavior analytics. They complement, not compete.

**Installation:**
```bash
npm install @next/third-parties
```

**Usage:**
```tsx
// app/layout.tsx
import { GoogleAnalytics } from "@next/third-parties/google"

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
      <GoogleAnalytics gaId="G-XXXXXXXXXX" />
    </html>
  )
}
```

**Events to track for launch:**
- `sign_up` -- New user registration
- `begin_checkout` -- User clicks upgrade button
- `purchase` -- Successful Stripe payment (fire from success page + confirm via webhook)
- `landing_cta_click` -- CTA button clicks on landing page
- `template_preview` -- Template browsed (engagement metric)

---

## 7. Performance Optimization (Product Hunt Readiness)

### sharp (already installed)

`sharp` is already in `package.json` as a transitive dependency of Next.js 16. It is used for image optimization in production (standalone mode). No additional installation needed, but verify it works on Railway's Linux environment.

**For PH readiness:** Ensure all landing page images are served via `next/image` with `sharp` optimization. This provides automatic WebP/AVIF conversion, responsive sizing, and lazy loading -- all critical for Lighthouse performance scores.

### No new performance libraries needed

The existing stack handles performance well:
- **Next.js 16 with Turbopack** -- Fast builds, automatic code splitting, Server Components for zero-JS landing page sections
- **TailwindCSS 4** -- Generates only used CSS, tiny output
- **React 19.2 + React Compiler** -- Automatic memoization, reduced re-renders
- **`output: "standalone"`** in next.config.ts -- Minimal production bundle for Railway

**Performance checklist for PH launch (no new deps):**
- Lighthouse score >= 90 on landing page
- Largest Contentful Paint < 2.5s
- Cumulative Layout Shift < 0.1
- Server Components for landing page static sections (zero client JS)
- Dynamic imports for heavy components (builder, template renderer)
- `loading.tsx` skeletons for route transitions

---

## Complete Installation Summary

### Frontend (npm) -- New packages only

```bash
# Payments
npm install @stripe/stripe-js

# Landing page animations
npm install motion

# Analytics
npm install @next/third-parties

# shadcn/ui components (copied, not installed)
npx shadcn@latest add badge separator tabs dialog accordion sheet switch
```

**Total new npm dependencies: 3** (`@stripe/stripe-js`, `motion`, `@next/third-parties`)

### Backend (Python) -- New packages only

```toml
# Add to pyproject.toml dependencies
"stripe>=14.3.0",
```

**Total new Python dependencies: 1** (`stripe`)

### Environment Variables -- New

```bash
# Backend (.env)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_MONTHLY=price_...
STRIPE_PRICE_ID_YEARLY=price_...

# Frontend (.env.local)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-...
```

---

## Database Schema Additions

**New columns on `users` table (Alembic migration):**

```python
# New fields on User model
subscription_tier: str = Field(default="free", max_length=20)      # "free" | "pro"
stripe_customer_id: str | None = Field(default=None, max_length=255)
stripe_subscription_id: str | None = Field(default=None, max_length=255)
subscription_status: str = Field(default="none", max_length=20)     # "none" | "active" | "past_due" | "canceled"
subscription_expires_at: datetime | None = Field(default=None)
```

**No new tables needed.** Stripe is the source of truth for billing data. We store only enough locally to gate features (tier, status, expiry). Full billing history, invoices, and payment methods live in Stripe and are accessed via the Customer Portal.

---

## What NOT to Add (and Why)

| Technology | Why NOT |
|------------|---------|
| `@stripe/react-stripe-js` | React bindings for Stripe Elements (custom payment forms). We use Stripe-hosted Checkout, so custom forms are unnecessary. Adding this signals the wrong architecture. |
| `stripe` (Node.js SDK) | All payment logic lives in the FastAPI backend. Adding a second Stripe SDK in Node.js would split payment handling across two services -- a maintenance and security hazard. |
| `next-seo` | Redundant with Next.js 16's built-in Metadata API. Creates dual ownership of meta tags. |
| `next-sitemap` | Overkill for 3-5 public pages. Built-in `sitemap.ts` is sufficient. |
| `@vercel/og` | Already included in Next.js 16 as `next/og`. Installing separately would add a duplicate dependency. |
| PostHog (at launch) | Valuable tool but adds setup complexity pre-launch. Install after launch when product analytics matters. GA4 covers launch-day needs. |
| Paddle / LemonSqueezy | Alternative payment providers. Stripe is the standard for SaaS, has better documentation, wider integration support, and the project is already committed to it via the milestone spec. |
| Custom subscription billing logic | Do not build custom invoice management, proration calculation, or retry logic. Stripe handles all of this. Your backend only needs to react to webhook events and update the local tier field. |
| Framer Motion (legacy name) | The `framer-motion` package still works but is the old name. Use `motion` (the rebranded package) with imports from `motion/react`. Same library, same API, current name. |
| GSAP | Now free for SaaS (since May 2025 Webflow acquisition), but imperative API does not fit React's declarative model. Every animation requires refs + useEffect vs Motion's declarative `<motion.div>`. More code, harder to maintain in React. Reserve GSAP for non-React or cinematic-grade projects. |
| Stripe Pricing Table embed | Stripe offers a no-code embeddable pricing table (`<stripe-pricing-table>` web component). While tempting, it provides less design control than building pricing cards with shadcn/ui + TailwindCSS. Since the landing page needs a specific design language matching the rest of the site, custom pricing UI with Stripe Checkout redirect is the better approach. The Stripe Pricing Table also cannot show feature comparison details in the way a custom component can. |

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Payment flow | Stripe Checkout (hosted) | Stripe Elements (embedded) | Checkout is hosted by Stripe -- zero PCI scope, handles SCA/3DS, mobile-optimized. Elements gives more design control but requires PCI SAQ-A compliance and more frontend code. For a two-plan product, Checkout is strictly better. |
| Subscription management | Stripe Customer Portal | Custom management UI | Portal is free, hosted, handles all edge cases (payment method update, proration, cancellation reasons, retention coupons). Building custom management UI is weeks of work with no user benefit. |
| Animation | Motion 12.x | CSS animations / GSAP | Motion provides the right balance: declarative React API, scroll triggers, spring physics, 17KB. CSS is too limited for orchestrated animations. GSAP is imperative and requires more boilerplate in React. |
| Analytics | GA4 via @next/third-parties | PostHog / Plausible / Mixpanel | GA4 is free, provides traffic attribution (critical for PH launch measurement), and @next/third-parties optimizes loading. PostHog is better for product analytics but adds pre-launch complexity. Plausible costs $9/mo with no conversion tracking. |
| OG images | Static PNG (designed) | Dynamic via next/og | Landing page content is static. A well-designed static OG image (1200x630) outperforms auto-generated images in visual quality. Dynamic OG is better for user-specific content (future feature). |
| SEO | Built-in Metadata API | next-seo | Next.js 16 Metadata API is mature and covers all SEO needs. next-seo predates the built-in API and is now redundant. |
| Tier gating (backend) | FastAPI Depends() | Middleware / decorator pattern | FastAPI's dependency injection is the idiomatic pattern. It composes naturally with existing `get_current_user`, is testable (override dependencies in tests), and is explicit per-endpoint. Global middleware would gate too broadly. |

---

## Integration Points with Existing Stack

### Backend integration map

| Existing File | What Changes | Why |
|---------------|-------------|-----|
| `app/core/config.py` | Add Stripe env vars (secret key, webhook secret, price IDs) | Stripe configuration follows existing pydantic-settings pattern |
| `app/models/user.py` | Add subscription fields (tier, stripe_customer_id, stripe_subscription_id, status, expires_at) | Tier gating reads from User model |
| `app/api/deps.py` | Add `require_pro` dependency function | Layers on existing `get_current_user` |
| `app/main.py` | Register new `stripe_router` | Same pattern as existing routers |
| New: `app/api/stripe.py` | Checkout session creation, webhook handler, portal session creation | New router for all Stripe endpoints |
| New: `app/services/stripe_service.py` | Stripe API calls, webhook event processing | Service layer keeps router thin |

### Frontend integration map

| Existing File | What Changes | Why |
|---------------|-------------|-----|
| `src/app/layout.tsx` | Add `<GoogleAnalytics>` component, expand metadata | Analytics + SEO for all pages |
| `src/lib/auth.tsx` (AuthProvider) | Include `subscription_tier` from /api/auth/me response | Tier state available app-wide |
| New: `src/app/(marketing)/page.tsx` | Landing page with route group | Separates marketing from app routes |
| New: `src/app/(marketing)/layout.tsx` | Marketing layout (no auth required) | Different layout from authenticated app |
| New: `src/hooks/useSubscription.ts` | Tier checking hook: isPro, limits, showUpgradePrompt | Reusable across all gated features |
| New: `src/components/upgrade-prompt.tsx` | Modal/dialog for upgrade prompts | Shown when free users hit Pro features |
| New: `src/app/api/og/route.tsx` or `src/app/opengraph-image.tsx` | OG image (static or generated) | Product Hunt sharing previews |

### Route structure recommendation

```
src/app/
  (marketing)/          # Route group -- no auth, public
    layout.tsx           # Marketing layout (header with CTA, footer)
    page.tsx             # Landing page
    pricing/page.tsx     # Optional dedicated pricing page
  (app)/                 # Route group -- requires auth
    layout.tsx           # App layout (sidebar, auth guard)
    dashboard/page.tsx   # Existing dashboard
    builder/[cvId]/...   # Existing builder
    settings/page.tsx    # New: account + subscription management
  login/page.tsx         # Existing
  register/page.tsx      # Existing
  checkout/
    success/page.tsx     # Post-checkout success page
    cancel/page.tsx      # Checkout canceled page
  robots.ts              # Crawl rules
  sitemap.ts             # Public page sitemap
  opengraph-image.png    # Default OG image (static file)
```

---

## Version Pinning (New Dependencies Only)

### Frontend (package.json additions)

```json
{
  "@stripe/stripe-js": "^8.6.0",
  "motion": "^12.26.0",
  "@next/third-parties": "^16.1.0"
}
```

### Backend (pyproject.toml addition)

```toml
"stripe>=14.3.0",
```

---

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Stripe Python SDK (v14.3.0) | HIGH | Verified via PyPI. Latest stable release Jan 28, 2026. |
| Stripe Checkout flow | HIGH | Official Stripe documentation. Standard SaaS pattern. |
| Stripe Customer Portal | HIGH | Official Stripe documentation. Production-proven. |
| @stripe/stripe-js (v8.6.1) | HIGH | Verified via npm. Current release. |
| Motion (v12.26.0) | HIGH | Verified via npm. 12M+ monthly downloads. Same library as framer-motion. |
| @next/third-parties (v16.1.x) | HIGH | Official Next.js package. Version tracks Next.js. |
| Next.js Metadata API | HIGH | Built-in to Next.js 16. Official documentation. |
| next/og (ImageResponse) | HIGH | Built-in to Next.js 16. Uses @vercel/og internally. |
| FastAPI Depends() for gating | HIGH | Core FastAPI pattern. Documented, tested, idiomatic. |
| GA4 for launch analytics | MEDIUM | Recommended for launch phase. Post-launch, supplement with product analytics (PostHog). |
| Static OG image over dynamic | MEDIUM | Judgment call. Static is simpler and higher quality for fixed content. Dynamic becomes valuable when content varies. |

---

## Sources

### Official Documentation (HIGH confidence)
- [Stripe Python SDK on PyPI](https://pypi.org/project/stripe/) -- v14.3.0, Jan 28, 2026
- [Stripe Checkout Quickstart (Next.js)](https://docs.stripe.com/checkout/quickstart?client=next) -- Official integration guide
- [Stripe Customer Portal](https://docs.stripe.com/customer-management) -- Self-service subscription management
- [Stripe Customer Portal Integration](https://docs.stripe.com/customer-management/integrate-customer-portal) -- API integration guide
- [Stripe Webhook Signatures](https://docs.stripe.com/webhooks/signature) -- Signature verification
- [Stripe Webhooks](https://docs.stripe.com/webhooks) -- Webhook handling best practices
- [@stripe/stripe-js on npm](https://www.npmjs.com/package/@stripe/stripe-js) -- v8.6.1
- [Motion (npm)](https://www.npmjs.com/package/motion) -- v12.26.2
- [Motion docs](https://motion.dev/) -- Official documentation
- [Motion upgrade guide](https://motion.dev/docs/react-upgrade-guide) -- framer-motion to motion migration
- [@next/third-parties (npm)](https://www.npmjs.com/package/@next/third-parties) -- v16.1.2
- [Next.js Third Party Libraries Guide](https://nextjs.org/docs/app/guides/third-party-libraries) -- Official guide
- [Next.js Metadata & OG Images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) -- Built-in metadata system
- [Next.js generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) -- API reference
- [Next.js ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response) -- OG image generation
- [Next.js sitemap.ts Convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) -- Built-in sitemap
- [Next.js opengraph-image Convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image) -- File-based OG images
- [GSAP Standard License](https://gsap.com/community/standard-license/) -- Free for commercial use since May 2025

### Community / Verified Sources (MEDIUM confidence)
- [FastAPI Stripe Integration Tutorial (FastSaaS, Oct 2025)](https://www.fast-saas.com/blog/fastapi-stripe-integration/) -- FastAPI + Stripe patterns
- [Stripe + Next.js 15 Complete Guide (Pedro Alonso, Oct 2025)](https://www.pedroalonso.net/blog/stripe-nextjs-complete-guide-2025/) -- Server Actions approach (reference, not used since our backend is FastAPI)
- [GA4 for Next.js 16 (Medium)](https://medium.com/@aashari/google-analytics-ga4-implementation-guide-for-next-js-16-a7bbf267dbaa) -- Implementation guide
- [Product Hunt Preparing for Launch](https://www.producthunt.com/launch/preparing-for-launch) -- Official PH launch guide
- [Product Hunt Launch Checklist 2025 (Whale)](https://usewhale.io/blog/product-hunt-launch-checklist/) -- Asset specs and requirements
- [PostHog vs Plausible (2025)](https://vemetric.com/blog/posthog-vs-plausible) -- Analytics comparison
- [Ultimate Next.js Metadata Guide 2025 (Boaris)](https://www.boar.is/p/nextjs-metadata) -- Metadata best practices
- [Framer Motion + Tailwind 2025 Stack](https://dev.to/manukumar07/framer-motion-tailwind-the-2025-animation-stack-1801) -- Animation patterns
- [Stripe Pricing Table Docs](https://docs.stripe.com/payments/checkout/pricing-table) -- Why we chose not to use it
- [OG Image Best Practices](https://www.opengraph.xyz/) -- 1200x630 standard, testing tools
- [GSAP Free for Commercial Use (CSS-Tricks)](https://css-tricks.com/gsap-is-now-completely-free-even-for-commercial-use/) -- License change context
