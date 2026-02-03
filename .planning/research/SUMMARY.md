# Project Research Summary

**Project:** TheCVbuilder v2.0 Monetization & Launch Readiness
**Domain:** SaaS monetization (Stripe payments, tier gating, landing page, Product Hunt launch)
**Researched:** 2026-02-02
**Confidence:** HIGH

## Executive Summary

TheCVbuilder v2.0 adds Stripe subscription payments ($9/mo, $69/yr), Free/Pro tier enforcement, an ATS-focused landing page, and Product Hunt launch readiness to an existing CV builder application. Research across four dimensions reveals a clear path: this is a standard SaaS monetization playbook with well-documented patterns, but several critical pitfalls can derail the launch if not addressed upfront.

The recommended approach centers on Stripe-hosted Checkout and Customer Portal (not custom payment forms), webhook-driven subscription state management (never trust redirect URLs), and aggressive server-side tier enforcement with UX-focused frontend gates. The existing Next.js + FastAPI architecture on Railway is well-suited for this expansion with minimal changes: add subscription columns to the User model, implement a webhook handler in FastAPI, and restructure the frontend with route groups for public marketing vs authenticated app pages. The stack additions are minimal (4 new dependencies: stripe Python SDK, @stripe/stripe-js, motion for landing page animations, @next/third-parties for Google Analytics) and all leverage official, production-proven libraries.

The top three risks are: (1) granting Pro access based on checkout redirects instead of webhook confirmation (revenue leak), (2) breaking Stripe webhook signature verification by parsing request bodies incorrectly in FastAPI (silent subscription failure), and (3) site crash from Product Hunt traffic spike (wasted launch window). All three have clear mitigation strategies that must be implemented in the first monetization phase. The research identifies a critical dependency path—Stripe webhooks must work before building checkout flows—and several features that can be developed in parallel (landing page, new templates, Product Hunt assets).

## Key Findings

### Recommended Stack

The v2.0 stack additions are intentionally minimal, leveraging official libraries and the existing Next.js 16 + FastAPI 0.128 foundation. No framework changes are needed.

**Core new technologies:**
- **stripe (Python >=14.3.0):** Official Stripe Python SDK for backend payment processing, webhook signature verification, and Customer Portal session creation. Integrates with existing FastAPI via new `/api/stripe` router.
- **@stripe/stripe-js (>=8.6.0):** Stripe.js loader for frontend (though barely needed—Stripe-hosted Checkout means the frontend only redirects to a URL, no embedded payment forms).
- **motion (>=12.26.0):** Animation library (formerly framer-motion) for landing page scroll-triggered reveals and hover effects. Replaces rejected alternatives like GSAP (imperative API doesn't fit React).
- **@next/third-parties (>=16.1.0):** Official Next.js package for optimized Google Analytics 4 loading, essential for measuring Product Hunt launch impact and conversion funnels.

**Architecture decisions:**
- Stripe-hosted Checkout (not Stripe Elements/custom forms) eliminates PCI compliance burden and reduces frontend code by 80%.
- Stripe Customer Portal (not custom billing UI) handles subscription management, payment method updates, and cancellation flows with zero custom code.
- FastAPI handles all Stripe logic (not Next.js API routes) maintaining the existing single-backend pattern.
- Next.js Metadata API and next/og (both built-in) replace rejected third-party SEO libraries like next-seo.
- Google Analytics 4 (free, unlimited) for launch analytics, defer PostHog (product analytics) to post-launch.

### Expected Features

Research identified a clear three-tier feature set: must-ship for launch, differentiators that boost conversion, and anti-features to actively avoid.

**Must have (table stakes):**
- Stripe Checkout for $9/mo and $69/yr subscriptions with webhook-driven subscription state sync
- Free tier: 1 CV, 3-4 basic templates, PDF export, full builder features (no watermarks, no artificial restrictions)
- Pro tier: unlimited CVs, all 11-13 templates, DOCX export, unlimited AI features (bullet improvement, JD tailoring, quality checks)
- Backend tier enforcement on every gated endpoint (CV count, template filtering, DOCX export, all AI endpoints)
- Frontend upgrade prompts (not hard blockers) shown when free users hit gates
- Stripe Customer Portal for self-service subscription management (cancel at period end, update payment method, view invoices)
- Public landing page with hero section, feature highlights, transparent pricing, social proof, and FAQ
- Product Hunt launch assets (240x240 thumbnail, 2+ gallery images at 1270x760, tagline under 60 chars, OG meta tags)

**Should have (competitive differentiators):**
- 3-5 new Pro-exclusive templates (visual differentiation between Free and Pro tiers)
- Upgrade prompt at the "aha moment" (when free user tries AI or creates second CV—maximum investment, natural conversion trigger)
- Annual plan savings badge showing "$39 saved per year" or "36% off" to drive annual subscriptions (reduces churn, improves cash flow)
- Before/after CV comparison on landing page (powerful visual proof of value)
- ATS anxiety hook with stat ("77% of job seekers worry about ATS") to address pain, not just features
- FAQ section addressing common objections ("Is it really free?" "Can I cancel anytime?")
- Email capture for non-ready visitors (Product Hunt traffic is discovery traffic—optimize for email, not just signups)
- Launch day offer (Product Hunt exclusive: 50% off first 3 months or lifetime deal for early supporters)

**Defer (v2+ or anti-features):**
- Custom billing UI (payment forms, invoice views, card management)—Stripe Checkout and Customer Portal handle all of this
- Free trial with credit card upfront—job seekers are risk-averse; Zety and ResumeGenius are heavily criticized for this dark pattern
- Usage-based pricing (per download, per AI call)—creates friction at moment of delivery; flat subscription is simpler
- Multiple pricing tiers beyond Free/Pro—premature without conversion data
- Interactive product demo on landing page—static mockup communicates 90% of value at 10% of effort
- Onboarding flow—retention play, not conversion play; ship payments first
- ATS scoring—already deferred in v1.0 PROJECT.md; existing AI features are sufficient Pro value
- OAuth/social login—no evidence of signup friction with email auth
- Referral/affiliate program—premature before product-market fit

### Architecture Approach

The existing TheCVbuilder architecture (Next.js 16 frontend + FastAPI 0.128 backend + PostgreSQL 16 on Railway, all EU-West region) requires surgical additions, not a rewrite. The critical insight is that ALL backend logic already flows through FastAPI—adding Stripe webhooks there maintains architectural consistency.

**Major components:**

1. **Stripe Webhook Handler (FastAPI)** — New public endpoint at `/api/stripe/webhook` (no JWT auth) that receives `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, and `invoice.payment_failed` events. Uses raw request body via `await request.body()` (not Pydantic models) for signature verification. Updates subscription state in PostgreSQL atomically with idempotency checks (store processed event IDs). This is the source of truth for tier access—never trust checkout redirect URLs.

2. **Subscription State Management (PostgreSQL)** — Add `tier` (VARCHAR, default 'free'), `stripe_customer_id` (VARCHAR, unique), and `tier_valid_until` (TIMESTAMPTZ) columns to existing `users` table for fast middleware checks. Add new `subscriptions` table (user_id FK, stripe_subscription_id, status, plan_id, current_period_start, current_period_end, cancel_at_period_end, timestamps) for full Stripe state audit trail. Derive `users.tier` from subscription status: `active`/`trialing`/`past_due` = "pro", else "free". Critical: store full Stripe status strings, not booleans—handle the 7+ subscription states (`incomplete`, `incomplete_expired`, `trialing`, `active`, `past_due`, `canceled`, `unpaid`, `paused`).

3. **Tier Enforcement Middleware (FastAPI)** — Extend existing `get_current_user()` dependency in `app/api/deps.py` to return User object with tier info (no new database query—tier is now on User model). Create `require_pro()` dependency that raises 403 if `user.tier != "pro"`. Define `TIER_LIMITS` config mapping tier to `max_cvs`, `allowed_templates`, `export_formats`, `ai_enabled`. Apply tier checks at: `POST /api/cvs` (count CVs before creating), `POST /api/cvs/{id}/duplicate` (same check), `PUT /api/cvs/{id}` (validate template_id against tier), `POST /api/export/{id}/docx` (require Pro), all `/api/ai/*` endpoints (require Pro).

4. **Frontend Route Groups (Next.js)** — Restructure with `(marketing)/` group for public pages (landing, pricing) using a marketing layout (header with CTA, footer) and `(app)/` group for authenticated pages (dashboard, builder, settings) using the existing app layout. Landing page is a Server Component (no "use client") with `dynamic = "force-static"` for CDN caching during Product Hunt spike. Extend existing AuthContext to include `tier`, `tier_valid_until` from `/api/auth/me` response. Create `useTier()` hook for conditional rendering (show upgrade prompts, lock icons, "Pro" badges).

5. **Stripe Checkout Flow (FastAPI + Next.js)** — Backend endpoint `POST /api/stripe/create-checkout-session` that creates/retrieves stripe_customer_id, calls `stripe.checkout.Session.create()` with the appropriate price_id (monthly or yearly), and returns the session URL. Frontend redirects to Stripe's hosted page via `window.location.href = checkout_url`. After payment, Stripe redirects to `success_url` (shows "processing" UI) and sends webhook (the actual tier upgrade). Second endpoint `POST /api/stripe/create-portal-session` creates Customer Portal session for subscription management, frontend redirects there.

**Data flow:** User pays on Stripe → Stripe sends webhook → FastAPI verifies signature + updates DB → Every API request checks `user.tier` from DB → Frontend mirrors tier state from `/api/auth/me` for UX.

### Critical Pitfalls

Research identified 20 pitfalls across critical/serious/moderate/minor severity. The top 5 that can break monetization if not addressed:

1. **Granting access based on checkout redirect instead of webhook** — Checkout success_url redirect is not proof of payment (can be spoofed, interrupted, or delayed by 3DS). This causes either revenue leak (users get Pro without paying) or support tickets (paying users stuck on Free because redirect failed). Prevention: Webhook handler for `checkout.session.completed` is the single source of truth. Never update `user.tier` from the frontend or success page. Store subscription state in PostgreSQL and derive tier from `subscription_status IN ('active', 'trialing', 'past_due')`.

2. **FastAPI body parsing breaks webhook signature verification** — The #1 Stripe + FastAPI integration failure. If webhook endpoint uses `body: dict` or a Pydantic model, FastAPI parses and re-serializes JSON, changing whitespace/key order. Stripe signature verification fails with `SignatureVerificationError` on every webhook. Subscriptions never sync. Prevention: Use `await request.body()` to get raw bytes, pass directly to `stripe.Webhook.construct_event(payload, sig_header, webhook_secret)`. Never parse the body before verification.

3. **Subscription state machine mismanagement (the past_due trap)** — Treating subscription as binary (active = Pro, else = Free) locks users out during `past_due` status (payment failed but Stripe is retrying for up to 4 weeks). This causes angry support tickets and churn. Prevention: Store full Stripe status string. Map `past_due` to Pro access with a warning banner ("Update your payment method"). Only revoke access for `canceled`, `unpaid`, `incomplete_expired`. Listen to `customer.subscription.updated` to catch all status transitions. Enable Stripe Smart Retries and dunning emails.

4. **Product Hunt site crash from traffic spike** — PH launch brings 2,000-5,000 visitors in 6-8 hours (5-10x normal traffic). Single Railway instance with default resources runs out of memory or connection pool, returns 500s during the most critical visibility window. Prevention: Enable 2-4 Railway replicas for FastAPI before launch day. Cache landing page as static Next.js SSG (`dynamic = "force-static"`). Bump PostgreSQL connection pool from 5 to 20. Load test with `locust` or `k6` simulating 100-200 concurrent users. Monitor Railway metrics dashboard real-time on launch day.

5. **Leaky feature gates (users access Pro features without paying)** — Current codebase has zero tier checks. Free users can hit `POST /api/cvs` unlimited times, access AI endpoints, export DOCX, use Pro templates via direct API calls. Frontend gating is trivially bypassed. Prevention: Centralized `check_tier_access()` dependency on every gated endpoint. Server-side enforcement is non-negotiable (frontend gates are UX only). Gate vectors: CV count check at POST/duplicate, template_id validation at PUT, tier check on DOCX export endpoint, `require_pro` dependency on all `/api/ai/*` routes.

**Secondary pitfalls to address:**
- **Paywalling core value before users experience it** — Free tier must allow building one complete, polished CV end-to-end. Gate scale (unlimited CVs, AI, DOCX), not core experience (basic templates, PDF export). Let users preview Pro templates with lock overlay (creates desire without blocking). Show "You've used your 3 AI improvements" at natural upgrade moment, not "UPGRADE NOW" on page load.
- **Product Hunt algorithm penalties from coordinated voting** — Asking friends/family to upvote simultaneously gets detected and discounted. Prevention: 2-4 weeks before launch, ask supporters to create PH accounts and be active (upvote others, comment). Stagger outreach across time zones. Never ask for upvotes directly—say "Check out our launch and share feedback." Focus on comments/discussions (50 upvotes from established users > 500 from new accounts).
- **$9/month pricing attracts high-churn users** — Research shows median SaaS entry-level is $29/user/month. CV builder competitors charge $15-25/month. $9/month may be too low, attracting price-sensitive users with high support demands and low LTV. Prevention: Validate willingness-to-pay before hardcoding. Consider starting at $12-15/month, $89-99/year. Frame annual as "2 months free" ($12/month or $99/year, "save $45"). Track LTV, not just conversion rate. A 2% conversion at $15/month earns more than 3% at $9/month.

## Implications for Roadmap

Based on dependency analysis and pitfall severity, the roadmap should follow this critical path with parallelizable work identified.

### Phase 1: Stripe Infrastructure & Database Foundation

**Rationale:** The longest dependency chain starts here. Webhook handler must exist and work before checkout flow, because payments without webhook confirmation = revenue leak. Database schema changes must be deployed before any tier-checking code runs to avoid 500 errors.

**Delivers:**
- PostgreSQL schema migration (add `tier`, `stripe_customer_id`, `tier_valid_until` to `users` table; create `subscriptions` table)
- Stripe webhook endpoint (`/api/stripe/webhook`) with signature verification, idempotency checks, and event handlers for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- Subscription state derivation logic (map Stripe status strings to tier access, handle `past_due` grace period)
- Stripe checkout session endpoint (`/api/stripe/create-checkout-session`) with customer creation
- Stripe Customer Portal session endpoint (`/api/stripe/create-portal-session`)
- Environment variables for Stripe keys, price IDs, webhook secret

**Addresses:**
- Pitfall 1 (checkout-based access), Pitfall 2 (webhook signature), Pitfall 3 (idempotency), Pitfall 4 (status state machine), Pitfall 11 (migration breaks auth), Pitfall 12 (webhook behind auth)

**Critical details:**
- Migration must create nullable columns with defaults (`tier VARCHAR DEFAULT 'free'`, `stripe_customer_id VARCHAR NULL`) so existing users get safe fallbacks
- Deploy migration BEFORE new code (Railway build process should run `alembic upgrade head` first)
- Webhook endpoint must use `await request.body()` for raw bytes, never parse before verification
- Webhook endpoint must NOT have `Depends(get_current_user)` auth dependency
- Test locally with `stripe listen --forward-to localhost:8000/api/stripe/webhook` before deploying

**Needs research-phase:** No—Stripe webhook patterns are well-documented in official docs.

### Phase 2: Backend Tier Enforcement

**Rationale:** Server-side gating must exist before building frontend gating UI. Technical users WILL probe gates. This phase makes the monetization model technically secure before it's user-visible.

**Delivers:**
- Tier enforcement infrastructure: `require_pro()` dependency, `get_tier_limits()` helper, `TIER_LIMITS` config
- CV count gating at `POST /api/cvs` and `POST /api/cvs/{id}/duplicate` (check count, raise 403 if Free user exceeds 1)
- Template tier filtering (maintain `FREE_TEMPLATES` set, validate `template_id` in `PUT /api/cvs/{id}`)
- DOCX export gating (`POST /api/export/{id}/docx` requires Pro)
- AI endpoint gating (add `require_pro` dependency to all routes in `/api/ai` router)
- Extend `/api/auth/me` response with `tier`, `tier_valid_until` fields

**Addresses:**
- Pitfall 6 (leaky feature gates), Pitfall 7 (paywalling core value—ensures gates are at right boundaries)

**Uses:**
- `TIER_LIMITS` config from STACK.md recommendation
- FastAPI dependency injection pattern (existing `get_current_user` as foundation)

**Critical details:**
- Check tier BEFORE performing the gated action (not after)
- 403 responses should include `X-Upgrade-Required: true` header for frontend parsing
- CV count check: `SELECT COUNT(*) FROM cvs WHERE user_id = :id` before creating
- Free templates list: 3-4 corporate/basic templates (enough to build a real CV, not artificially restrictive)
- Grandfather existing content: users with >1 CV keep all existing CVs (read-only if over limit) but cannot create new ones

**Needs research-phase:** No—FastAPI dependency patterns are well-established.

### Phase 3: Frontend Tier Context & Upgrade Prompts

**Rationale:** With backend enforcement secure, add UX layer that mirrors tier state and shows upgrade prompts at natural extension points. This phase makes monetization visible to users without introducing security risks (since backend already enforces).

**Delivers:**
- Extend `UserResponse` type and `AuthProvider` context to include `tier`, `tier_valid_until` from `/api/auth/me`
- `useTier()` hook providing `tier`, `isPro`, `canCreateCV`, `canUseAI`, `canExportDOCX`, `isTemplateAvailable` helpers
- `<UpgradePrompt>` component (shadcn/ui Dialog or Sheet) shown when free users hit gates
- Template catalog UI updates: show all templates, add "Pro" badge on premium templates, show lock overlay with upgrade CTA on Pro templates
- Dashboard UI: show CV count limit badge ("1/1 CVs used—Upgrade for unlimited")
- Builder UI: gate AI features (show blurred preview with "Unlock with Pro" CTA), gate DOCX export button

**Addresses:**
- Pitfall 7 (paywalling core value—upgrade prompts are contextual, not blockers), UX for tier boundaries

**Uses:**
- Existing AuthContext pattern
- shadcn/ui Dialog/Sheet components for upgrade prompts
- Tier limits from backend `TIER_LIMITS` config

**Critical details:**
- Frontend gating is for UX only—never rely on it for security
- Show what users are missing, not just "UPGRADE"—preview AI suggestions blurred, show Pro template mockups
- Upgrade prompts link to checkout flow: "Upgrade to Pro" button calls `POST /api/stripe/create-checkout-session` and redirects
- Success page shows "processing your payment" until webhook fires and tier updates (poll `/api/auth/me` or use toast notification)

**Needs research-phase:** No—React context patterns and shadcn/ui are established.

### Phase 4: Landing Page & Pricing Page (Parallelizable with Phases 1-3)

**Rationale:** Landing page is entirely independent of payment infrastructure. Can be built in parallel with Stripe work. Must be complete before Product Hunt launch but doesn't block tier gating development.

**Delivers:**
- Route group restructure: `(marketing)/` for public pages, `(app)/` for authenticated pages
- Marketing layout component (header with "Start Free" CTA, footer with legal links)
- Landing page (`(marketing)/page.tsx`) as Server Component with `dynamic = "force-static"` for CDN caching
- Hero section: ATS-focused headline ("Stop Getting Rejected by ATS Systems"), subheading, single primary CTA, static CV mockup/screenshot
- Feature highlights section (3-5 cards: transparent AI, ATS optimization, PDF+DOCX export, true free tier)
- Pricing section: Free vs Pro comparison table with transparent pricing, annual/monthly toggle defaulting to annual, "Save 36%" badge on annual
- Social proof section (placeholder for metrics: "500+ CVs created," beta testimonials)
- FAQ section (accordion: "Is it really free?" "Can I cancel anytime?" "Will my resume pass ATS?")
- Mobile responsive design (40%+ of PH traffic is mobile)
- OG meta tags for Product Hunt sharing (og:image, og:title, og:description)

**Addresses:**
- Pitfall 10 (feature-focused copy instead of pain), Pitfall 13 (annual/monthly toggle confusion)

**Uses:**
- motion (for scroll-triggered animations, hover effects—landing page only, not in builder)
- shadcn/ui components: Badge, Separator, Tabs (pricing toggle), Accordion (FAQ)
- Next.js Metadata API for SEO (built-in)
- Static CV mockup rendered with existing `CVRenderer` component or pre-designed image

**Critical details:**
- Lead with pain, not features: "77% of job seekers worry about ATS" stat, before/after CV comparison
- Frame annual in monthly terms: "$5.75/mo (billed annually)" vs "$9/mo (billed monthly)", show "Save $39/year"
- Single clear CTA repeated 3+ times: "Start Building Your CV—Free" linking to `/register`
- Server Component for fast LCP (<2.5s)—critical for PH traffic that bounces if slow
- Pricing page can show Free tier for comparison but landing page CTA should emphasize "Start Free" to reduce friction

**Needs research-phase:** No—landing page best practices are extremely well-documented.

### Phase 5: Product Hunt Launch Preparation (Parallelizable, Non-Code)

**Rationale:** Launch assets and community building happen in parallel with development. Several tasks must start 2-4 weeks before launch (community engagement, "Coming Soon" page) but don't block code work.

**Delivers:**
- Product Hunt assets: 240x240 thumbnail (logo or product icon), 2+ gallery images at 1270x760 (builder UI, template catalog, AI suggestions, exported PDF)
- Tagline under 60 characters: "ATS-optimized CV builder with transparent AI" (47 chars) or similar
- Maker comment / first comment (3-4 paragraphs: what you built, why, what makes it different, what feedback you're seeking)
- Product Hunt "Coming Soon" page set up 2-4 weeks before launch to collect followers (followers drive 3-5x better rankings)
- Community engagement: Reddit (r/resumes, r/jobs, r/SideProject), IndieHackers, Product Hunt discussions—start 4 weeks before to build relationships
- Optional: 60-90 second YouTube demo video showing builder → AI improve → export
- Optional: Product Hunt exclusive discount (Stripe coupon code: 50% off first 3 months, time-limited)
- GA4 measurement ID configured in `@next/third-parties` GoogleAnalytics component
- Load testing with `locust` or `k6` (simulate 100-200 concurrent users hitting signup, dashboard, landing page)
- Railway scaling configuration: enable 2-4 replicas for FastAPI backend before launch morning

**Addresses:**
- Pitfall 5 (traffic spike crash), Pitfall 8 (coordinated voting penalty), Pitfall 17 (no first comment), Pitfall 19 (PH as only channel)

**Uses:**
- @next/third-parties for GA4
- Railway horizontal scaling
- Stripe coupon codes for launch deals

**Critical details:**
- Launch timing: 12:01 AM PST on Tuesday/Wednesday/Thursday for max organic traffic
- Never ask for upvotes directly—ask supporters to "check out our launch and share feedback"
- 2-4 weeks before: supporters create PH accounts and start being active (new accounts carry near-zero weight)
- Stagger outreach across time zones (US at 12:01 AM PST, EU in their morning, Asia in their evening)
- Respond to every PH comment within 30 minutes on launch day (maker engagement signals genuine product)
- Railway replicas: scale up morning of launch, scale back down 48 hours later to control costs ($10-20 extra for spike window)
- Landing page cached as static (SSG/ISR) so PH traffic hits CDN, not Next.js server

**Needs research-phase:** No—Product Hunt launch patterns are well-documented in 2025-2026 guides.

### Phase 6: Templates & Polish (Parallelizable with Phase 4)

**Rationale:** New templates are content work, not architecture work. Design-heavy, code-light. Can be developed in parallel with landing page since they use the existing template system.

**Delivers:**
- 3-5 new Pro-exclusive template configs (add to existing template registry with `tier: "pro"` field)
- Template designs: noticeably more polished/modern than free templates while remaining ATS-safe (single column, clear hierarchy, machine-readable)
- Template tier badges in catalog UI (show "Pro" badge, lock icon, preview with upgrade CTA for free users)

**Addresses:**
- Free vs Pro visual differentiation (creates template envy, drives upgrades)

**Uses:**
- Existing template system (add config objects in `templates/` directory or equivalent)
- Template tier field referenced by backend filtering and frontend badge display

**Critical details:**
- Free templates (3-4): corporate/basic but not ugly—users must be able to build a professional-looking CV
- Pro templates: modern, creative, or industry-specific (creative, tech, executive) while staying ATS-safe
- Let free users preview Pro templates (show full mockup with lock overlay) to create desire

**Needs research-phase:** No—template design is content work using existing system.

### Phase 7: Graceful Downgrade & Dunning Flows (Final Polish)

**Rationale:** After core monetization works (Phases 1-3), add retention features that prevent involuntary churn and improve UX for subscription lifecycle edge cases.

**Delivers:**
- Downgrade handling: when `subscription_status` transitions to `canceled` or `unpaid`, set `user.tier = "free"` but keep all existing CVs (read-only access, cannot create new ones until user deletes down to 1 or upgrades)
- Dunning flow: enable Stripe Smart Retries and Customer Emails in Stripe Dashboard settings
- In-app warning banner: when `subscription_status = "past_due"`, show persistent yellow banner "Your payment failed. Update your payment method to keep Pro features" with link to Customer Portal
- Settings page: "Manage Subscription" button that creates Customer Portal session and redirects (one API call: `POST /api/stripe/create-portal-session`)
- Grandfather existing content: tag users who existed before monetization launch with `grandfathered_at` timestamp, keep their existing multi-CV access (read-only) but apply new limits going forward
- Pre-launch communication: email existing users 2 weeks before launch explaining the change, offering early supporter discount

**Addresses:**
- Pitfall 14 (no dunning flow), Pitfall 15 (handling existing free users), retention and churn mitigation

**Uses:**
- Stripe Customer Portal (hosted by Stripe, zero custom UI)
- Stripe dunning email configuration (free, built-in)

**Critical details:**
- Never delete user data behind a gate—gate restricts future actions, not past content
- `past_due` = Pro access + warning banner (Stripe retries for up to 4 weeks)
- `canceled` = revert to Free tier but keep data, show "reactivate subscription" CTA
- Customer Portal link: Settings page or in-app banner → `POST /api/stripe/create-portal-session` → redirect to `portal_session.url`

**Needs research-phase:** No—Stripe Customer Portal and dunning are documented features.

### Phase Ordering Rationale

**Why this dependency chain:**
1. Stripe infrastructure must exist before checkout (payments without webhooks = broken)
2. Database schema must precede code (code expects columns that don't exist = 500s)
3. Backend enforcement before frontend UI (security before UX)
4. Landing page and templates are parallelizable (no technical dependencies on Stripe work)

**How this avoids pitfalls:**
- Building webhook handler first prevents Pitfall 1 (checkout-based access) from ever happening
- Deploying migration with nullable defaults prevents Pitfall 11 (breaking auth)
- Backend gating before frontend prevents Pitfall 6 (leaky gates)
- Load testing and scaling in Phase 5 prevents Pitfall 5 (traffic spike crash)
- Graceful downgrade in Phase 7 prevents Pitfall 15 (retroactive restrictions angering users)

**Parallelizable work streams:**
- Stream 1: Phases 1-3 (critical path, sequential)
- Stream 2: Phase 4 (landing page, independent)
- Stream 3: Phase 6 (templates, design work)
- Stream 4: Phase 5 (PH assets, community building—non-code)

**Launch gate:** Phases 1-5 must be complete. Phase 6 (templates) can ship with 3 new templates initially, add more post-launch. Phase 7 (dunning/downgrade polish) is not a launch blocker but should ship within 2 weeks of launch to protect revenue.

### Research Flags

Phases with well-documented patterns (skip research-phase):
- **Phase 1 (Stripe infrastructure):** Official Stripe docs are comprehensive, FastAPI integration patterns well-established. No additional research needed.
- **Phase 2 (Backend tier enforcement):** FastAPI dependency injection is core framework pattern, extensively documented. Skip research.
- **Phase 3 (Frontend tier context):** React context and shadcn/ui are well-documented, standard patterns. Skip research.
- **Phase 4 (Landing page):** SaaS landing page best practices are extremely well-documented across dozens of sources. Skip research.
- **Phase 5 (Product Hunt prep):** 2025-2026 PH launch guides are abundant and consistent. Skip research.
- **Phase 6 (Templates):** Uses existing template system, content work. Skip research.
- **Phase 7 (Dunning/downgrade):** Stripe Customer Portal and dunning are documented features. Skip research.

**No phases need research-phase calls.** All v2.0 work uses standard SaaS monetization patterns with official library support.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All libraries verified via official docs and npm/PyPI. Versions confirmed current (Jan-Feb 2026). Stripe is the de facto standard for SaaS payments. |
| Features | HIGH | Free/Pro tier structure validated against multiple CV builder competitors (FlowCV, Rezi, Teal). Table stakes features sourced from official Stripe docs. PH requirements from official PH site. |
| Architecture | HIGH | Stripe webhook patterns verified in official Stripe docs. FastAPI integration confirmed via official SDK and multiple tutorials. Next.js route groups and Server Components are documented features. |
| Pitfalls | MEDIUM-HIGH | Critical pitfalls (1-5) verified via official Stripe docs and Railway docs. Serious pitfalls (6-9) based on competitor mistakes and SaaS research. Moderate/minor pitfalls (10-20) based on community sources and launch reports. The specific $9/month pricing concern (Pitfall 9) is judgment-based (industry benchmarks say median is $29/month, but CV builders skew lower). |

**Overall confidence:** HIGH

The v2.0 monetization scope is a solved problem domain. Stripe handles 99% of payment complexity. The architecture changes are surgical additions to existing patterns. The main execution risk is not "how to build this" (well-documented) but "avoiding the 5 critical pitfalls" (well-identified with clear prevention strategies).

### Gaps to Address

**Pricing validation:** The $9/mo, $69/yr pricing is set but not validated. Consider A/B testing $12/mo, $99/yr or running willingness-to-pay survey with existing users before hardcoding Stripe prices. Revenue impact: 2% conversion at $15/mo > 3% conversion at $9/mo.

**Existing user data migration:** Research identified the need to grandfather existing content but didn't specify implementation details. During Phase 1 migration, tag existing users with `grandfathered_at = NOW()` timestamp. In Phase 2 tier checks, if `user.grandfathered_at IS NOT NULL`, allow read-only access to all existing CVs regardless of count, but enforce 1-CV limit on new CV creation. Communicate this to users 2 weeks before launch.

**Product Hunt timing:** Research recommends Tuesday/Wednesday/Thursday at 12:01 AM PST. Confirm launch date 2-4 weeks in advance to allow time for "Coming Soon" page and community engagement. Avoid holidays, major tech events, and Fridays (low traffic).

**Railway cost during spike:** 2-4 replicas for 48 hours estimated at $10-20 extra. Verify Railway pricing and budget before launch. Set up billing alerts to avoid surprise charges.

**Template design capacity:** Phase 6 requires 3-5 new Pro templates. This is design work, not engineering. If solo developer, consider commissioning 2-3 templates from a designer (Fiverr/Upwork, ~$50-100 per template) to maintain velocity.

**Analytics setup:** GA4 measurement ID must be created in Google Analytics dashboard before deploying Phase 5. Set up conversion events (sign_up, begin_checkout, purchase) for funnel tracking. Create a pre-launch checklist with all GA4 event tracking codes tested in staging.

## Sources

### Primary (HIGH confidence)

**Stripe Official Documentation:**
- [Stripe subscriptions webhooks](https://docs.stripe.com/billing/subscriptions/webhooks) — webhook-driven state management
- [Stripe subscription lifecycle](https://docs.stripe.com/billing/subscriptions/overview) — status state machine
- [Stripe Customer Portal](https://docs.stripe.com/customer-management) — self-service billing
- [Stripe webhook signatures](https://docs.stripe.com/webhooks/signature) — signature verification
- [stripe PyPI (v14.3.0)](https://pypi.org/project/stripe/) — Python SDK version confirmation
- [@stripe/stripe-js npm (v8.6.1)](https://www.npmjs.com/package/@stripe/stripe-js) — frontend library

**Next.js Official Documentation:**
- [Next.js Metadata API](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) — SEO meta tags
- [Next.js generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) — dynamic metadata
- [Next.js ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response) — OG image generation
- [@next/third-parties npm (v16.1.x)](https://www.npmjs.com/package/@next/third-parties) — Google Analytics integration

**Product Hunt Official:**
- [Product Hunt: Preparing for Launch](https://www.producthunt.com/launch/preparing-for-launch) — official launch guide
- [Product Hunt: How to Post a Product](https://help.producthunt.com/en/articles/479557-how-to-post-a-product) — asset requirements

**Railway Official:**
- [Railway horizontal scaling](https://blog.railway.com/p/launch-week-01-horizontal-scaling) — replica configuration
- [Railway docs: Scaling](https://docs.railway.com/reference/scaling) — resource management

### Secondary (MEDIUM confidence)

**Stripe Integration Tutorials:**
- [FastSaaS: FastAPI Stripe Integration (2025)](https://www.fast-saas.com/blog/fastapi-stripe-integration/) — FastAPI webhook patterns
- [Medium: Stripe subscriptions with FastAPI](https://medium.com/@ojasskapre/implementing-stripe-subscriptions-with-supabase-next-js-and-fastapi-666e1aada1b5) — architecture reference
- [Blog: FastAPI Stripe webhook template](https://blog.frank-mich.com/fastapi-stripe-webhook-template/) — raw body parsing

**SaaS Pricing & Conversion:**
- [SaaS Pricing Benchmark Study 2025](https://www.getmonetizely.com/articles/saas-pricing-benchmark-study-2025-key-insights-from-100-companies-analyzed) — $29/month median
- [ProductLed: Free-to-paid conversion](https://productled.com/blog/boost-your-saas-free-to-paid-conversion-rate) — 2-5% baseline conversion
- [Paddle: Annual plans research](https://www.paddle.com/resources/annual-plans) — annual vs monthly split
- [Medium: Annual vs monthly SaaS billing](https://medium.com/@zibly.ai/the-annual-vs-monthly-saas-billing-dilemma-optimizing-cash-flow-churn-and-conversion-in-2025-d1480b1179e0) — framing guidance

**Product Hunt Launch:**
- [Hackmamba: How to launch on PH in 2026](https://hackmamba.io/developer-marketing/how-to-launch-on-product-hunt/) — algorithm changes
- [Dub.co: Product Hunt playbook](https://dub.co/blog/product-hunt) — #1 Product of Day case study
- [Key-G: 47-step PH launch checklist](https://key-g.com/blog/product-hunt-launch-checklist-47-steps-to-rank-no-1-in-2025/) — comprehensive preparation
- [Demand Curve: PH launch guide](https://www.demandcurve.com/playbooks/product-hunt-launch) — in-depth strategy

**Landing Page Best Practices:**
- [KlientBoost: 51 high-converting SaaS landing pages](https://www.klientboost.com/landing-pages/saas-landing-page/) — 2025 examples
- [SaaSFrame: 10 landing page trends for 2026](https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples) — design patterns
- [Unbounce: 27 best SaaS landing pages](https://unbounce.com/conversion-rate-optimization/the-state-of-saas-landing-pages/) — conversion optimization

**Tier Gating & Freemium:**
- [Orb: Feature gating strategies](https://www.withorb.com/blog/feature-gating) — gate design
- [Demogo: Feature gating for conversions](https://demogo.com/2025/06/25/feature-gating-strategies-for-your-saas-freemium-model-to-boost-conversions/) — timing strategies
- [First Page Sage: SaaS freemium conversion rates](https://firstpagesage.com/seo-blog/saas-freemium-conversion-rates/) — 2-5% benchmark

**Competitor Research:**
- [FlowCV](https://flowcv.com/) — 1 free CV model, 4.9/5 Trustpilot
- [Rezi pricing](https://www.rezi.ai/) — $29/mo Pro, $149 lifetime
- [LaunchPedia: How Rezi grew to $5M+ revenue](https://launchpedia.co/rezi-growth-strategy/) — CV builder monetization case study

### Tertiary (LOW confidence, needs validation)

**CV Builder Market Research:**
- [Local AI Master: Resume SaaS pricing strategy](https://localaimaster.com/blog/resume-saas-pricing-strategy) — pricing psychology (single source)
- [PR Newswire: 77% ATS anxiety stat](https://www.prnewswire.com/) — cited in multiple places but original study not verified
- [Vena: SaaS churn rate benchmarks 2025](https://www.venasolutions.com/blog/saas-churn-rate) — 16% churn for resume builders (Rezi data, not independently verified)

---
*Research completed: 2026-02-02*
*Ready for roadmap: yes*
