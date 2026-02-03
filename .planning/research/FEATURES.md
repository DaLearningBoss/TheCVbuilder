# Feature Landscape: Monetization & Launch Readiness

**Domain:** SaaS CV/Resume builder -- payments, tier gating, landing page, Product Hunt launch
**Milestone:** v2.0 Monetization & Launch Readiness
**Researched:** 2026-02-02
**Overall confidence:** HIGH (Stripe docs verified, competitor pricing analyzed, PH launch patterns well-documented)

---

## Context: What Already Exists

Before defining what to build, here is what TheCVbuilder already has (all validated/shipped in v1.0):

| Area | Existing Features |
|------|-------------------|
| **Builder** | Step-by-step flow, 7 sections, drag-and-drop reorder, hide/rename sections, progress indicator, undo/redo, autosave, localStorage backup |
| **Templates** | 8+ ATS-safe templates across 4 categories, customization (fonts, spacing, margins, accent color), split-screen live preview |
| **Export** | PDF (ReportLab, server-side), DOCX (python-docx), smart file naming |
| **AI** | Bullet improvement (2-3 options, accept/reject, tone control), JD tailoring (keyword suggestions), quality checks (weak language, cliches, gaps, dates) |
| **Management** | Multi-CV dashboard (create, duplicate, label by role), CV import (text/PDF/DOCX) |
| **Auth** | Email signup/login, persistent sessions (7-day JWT) |

**What v2.0 adds:** Stripe payments, free/Pro tier enforcement, landing page, additional templates, Product Hunt launch readiness.

---

## Table Stakes

Features that MUST ship for a credible monetization launch. Missing any of these means the payment flow is broken, trust is lost, or conversion is impossible.

### Stripe Payment Infrastructure

| Feature | Why Required | Complexity | Dependencies |
|---------|-------------|------------|--------------|
| **Stripe Checkout (hosted) for subscriptions** | Industry standard for SaaS payments. Handles PCI compliance, payment UI, card validation. Never build your own checkout form. | Medium | Stripe account, product/price configuration in Stripe Dashboard |
| **Two price options: $9/mo and $69/yr** | Annual option at ~36% discount is standard conversion psychology. Resume builder market ranges $7-30/mo; $9/mo is competitive. Annual locks in revenue against inherently high churn (~16% monthly per Rezi data). | Low | Stripe price IDs configured in Dashboard |
| **Webhook endpoint for payment events** | The ONLY reliable way to confirm payments. Success page redirects can be faked. Must handle: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`. | Medium | FastAPI endpoint, Stripe webhook secret, signature verification |
| **Subscription status stored in database** | User's tier (free/pro), Stripe customer ID, subscription ID, and current_period_end must be persisted. Every API request checks this. | Medium | New columns on users table or new subscriptions table, Alembic migration |
| **Stripe Customer Portal for self-service** | Pre-built Stripe-hosted UI where users update payment method, view invoices, cancel/downgrade. Eliminates need to build billing management UI. Configure: allow cancellations, collect cancellation reasons, offer retention coupons. | Low | Stripe Dashboard configuration, one API endpoint to create portal session |
| **Cancel at period end (not immediate)** | User keeps Pro access until billing period ends. Industry standard. Reactivation possible before period end. Stripe supports this natively. | Low | Stripe API flag `cancel_at_period_end` |

**Confidence:** HIGH -- All sourced from official Stripe documentation and multiple FastAPI+Stripe implementation tutorials.

### Tier Gating (Free vs Pro Enforcement)

| Feature | Why Required | Complexity | Dependencies |
|---------|-------------|------------|--------------|
| **Backend tier-check middleware/dependency** | Server-side enforcement is non-negotiable. Technical users WILL probe gates. Every Pro-only API endpoint must verify subscription status before proceeding. Use FastAPI dependency injection pattern. | Medium | Subscription status in DB, `get_current_user` dependency extended with tier info |
| **Free tier limits: 1 CV** | Aligns with FlowCV (1 free CV) and Rezi (1 free resume). Enough to experience full builder value. More CVs is the natural upgrade trigger for active job seekers applying to multiple roles. | Low | CV count check on create endpoint |
| **Free tier limits: basic templates only** | Gate premium/creative templates behind Pro. Free gets 3-4 corporate/basic templates. Enough variety to build a real CV, but Pro templates are visually differentiated. | Low | Template metadata includes `tier` field, filter on template list endpoint |
| **Free tier limits: PDF export only (no DOCX)** | PDF is the primary deliverable -- letting free users export PDF means they get real value. DOCX gated to Pro because it is a power-user need (employer-requested format). | Low | Check tier on DOCX export endpoint |
| **Free tier limits: no AI features** | AI features have real per-call cost (GPT-4o-mini). Gating AI behind Pro protects margins AND creates the strongest conversion trigger after users manually write bullets and wish they had help. | Low | Check tier on all `/api/ai/*` endpoints |
| **Frontend upgrade prompts (not blockers)** | When free user hits a gate, show what they are missing with a clear upgrade CTA. Never a dead end -- always show the path to unlock. "Unlock AI suggestions -- Upgrade to Pro" with preview of what Pro offers. | Medium | `FeatureGate` wrapper component, `useFeatureAccess` hook, upgrade modal/drawer |
| **Graceful downgrade handling** | When Pro expires (cancellation or payment failure), user keeps their data but loses Pro access. Must NOT delete CVs beyond free limit -- just prevent creating new ones. Read-only access to all existing CVs. | Medium | Downgrade webhook handler, read-only vs create permission distinction |

**Confidence:** HIGH -- Feature gating patterns well-documented across multiple SaaS implementation guides. Free tier composition based on competitor analysis (FlowCV, Rezi, Teal models).

### Landing Page

| Feature | Why Required | Complexity | Dependencies |
|---------|-------------|------------|--------------|
| **Public landing page (unauthenticated)** | Cannot launch without a marketing page. Product Hunt traffic lands here. Must convert visitors to signups. Current app requires auth to see anything. | Medium | New Next.js route (`/` or `/landing`), separate from authenticated app shell |
| **Hero section with value proposition above the fold** | "The most important element" per every SaaS landing page guide. Must answer what, who, why in 7-12 words. Repositioning CTA above the fold lifted conversions 28% in documented case. For TheCVbuilder: ATS anxiety hook (77% of job seekers have ATS anxiety). | Medium | Headline copy, subheading, primary CTA button |
| **Static CV mockup/screenshot in hero** | Users want to SEE the product before signing up. 2026 trend: "show the product in the first screen." Static mockup is fastest to build while communicating quality. Not an interactive demo -- that is scope creep. | Low | Design asset (screenshot of a polished CV in the builder) |
| **Feature highlights section** | Communicate what makes TheCVbuilder different: transparent AI, ATS optimization, both PDF+DOCX, free tier. 3-5 feature cards with icons. | Low | Content + icons (Lucide already in deps) |
| **Social proof section** | Trust indicators near CTA boost conversion. At launch: "Built by [maker]" + tech credibility. Post-launch: user count, testimonials, "As seen on Product Hunt." | Low | Placeholder for metrics, PH badge post-launch |
| **Pricing section** | Free vs Pro comparison table. Transparent pricing builds trust -- the #1 competitor complaint is hidden fees. Show exactly what is free, what is Pro. | Low | Pricing table component with CTA buttons |
| **Single primary CTA** | "Start Building Your CV -- Free" or "Create Your ATS-Optimized CV." One clear action. Singular focus = higher conversion. Avoid multiple competing CTAs. | Low | Links to signup/register page |
| **Mobile responsive** | 60% of Product Hunt traffic is mobile. Landing page MUST render perfectly on all screen sizes. | Medium | Responsive TailwindCSS layout |
| **Fast load (LCP < 2.5s)** | Google Core Web Vitals and user patience. No heavy hero videos or animations that delay first paint. Static image in hero is the right call. | Low | Next.js static page, optimized image |

**Confidence:** HIGH -- SaaS landing page best practices are extremely well-documented across KlientBoost (51 examples), SaaSFrame (2026 trends), Demand Curve, and Unbounce.

### Product Hunt Launch Readiness

| Feature | Why Required | Complexity | Dependencies |
|---------|-------------|------------|--------------|
| **Product Hunt listing assets** | Thumbnail (240x240 PNG/GIF), 2+ gallery images (1270x760), optional YouTube video. First gallery image = social sharing meta image. | Low | Design work, not code |
| **Tagline (under 60 characters)** | "Be descriptive, not clever." Example: "ATS-optimized CV builder with transparent AI" (47 chars). | Low | Copywriting |
| **Maker comment / first comment** | Product Hunt expects the maker to post the first comment explaining the product story, motivation, and what makes it different. | Low | Written content |
| **"Coming Soon" page on Product Hunt** | Collect email followers pre-launch. Followers drive 3-5x better rankings. Must be set up weeks before launch. | Low | Product Hunt account setup |
| **Landing page optimized for PH traffic** | Consider adding a PH-specific banner or badge on launch day. Optimize for email capture (PH is a discovery channel -- prioritize signups over purchases). | Low | Conditional banner component |
| **Meta tags / OG image** | When PH links to your site, the preview image matters. Set og:image, og:title, og:description on landing page. | Low | Next.js metadata in layout |

**Confidence:** HIGH -- Product Hunt requirements are published on their official site and verified across multiple 2025-2026 launch guides.

---

## Differentiators

Features that are NOT strictly required for launch but create competitive advantage, improve conversion, or strengthen the Product Hunt positioning.

### Conversion Optimization

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Upgrade prompt at the "aha moment"** | Show upgrade prompt when free user tries to use AI or create a second CV -- the exact moment they feel the limitation. This is the #1 conversion trigger per pricing research: "gate at the moment of maximum investment." | Medium | Requires thoughtful UX design. Not a blocker popup -- a contextual prompt with value preview. |
| **Annual plan savings badge** | Show "$39 saved per year" or "36% off" badge on annual option. Pricing psychology: anchor to monthly price, show savings. Annual plans reduce effective churn and increase LTV. | Low | UI element in pricing section and checkout flow. |
| **Pro feature preview for free users** | Let free users SEE AI suggestions (blurred or truncated) without being able to apply them. "Preview what Pro offers" reduces friction to upgrade because user sees the value before paying. | Medium | Render AI results with blur overlay + unlock CTA. More engineering than simple gate. |
| **Trial period or money-back guarantee** | 7-day money-back guarantee reduces purchase anxiety for job seekers (who are risk-averse and often budget-conscious). Not a free trial -- they pay upfront but can get refund. Stripe supports refunds via API. | Low | Policy decision + Stripe refund API. Landing page copy change. |

### Additional Templates (3-5 Polished Templates)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **3-5 new Pro-exclusive templates** | Visual differentiation between free and Pro tiers. Pro templates should be noticeably more polished/modern while remaining ATS-safe. Creates template envy that drives upgrades. | Medium | New template config objects in existing template system. Design-heavy, code-light. |
| **Template tier badges** | Show "Pro" badge on premium templates in the catalog. Free users see them but cannot select. Creates aspiration without blocking the experience. | Low | `tier` field on template config, badge UI in catalog. |

### Landing Page Enhancements

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Before/after CV comparison** | Show a "before" (plain text resume) and "after" (TheCVbuilder output) side by side. Powerful visual proof of value. Common pattern in resume builder marketing. | Low | Static images or HTML mockup. No interactivity needed. |
| **ATS anxiety hook with stat** | "77% of job seekers worry about ATS" -- stat from PR Newswire research. Fear-based hooks work for resume tools. "97.8% of Fortune 500 use ATS" is another strong stat. | Low | Copy in hero or feature section. |
| **FAQ section** | Address common objections: "Is it really free?" "How is this different from Zety?" "Will my resume pass ATS?" "Can I cancel anytime?" Reduces bounce from undecided visitors. | Low | Accordion component with Q&A pairs. |
| **Email capture for non-ready visitors** | Not everyone will sign up immediately. Offer "Get ATS tips + launch updates" email capture for visitors who are not ready to commit. Product Hunt traffic is discovery traffic -- optimize for email capture. Target: 1,000+ emails. | Medium | Email input component, backend storage (or simple Mailchimp/ConvertKit integration). |

### Product Hunt Launch Amplifiers

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Launch day offer** | "Product Hunt exclusive: 50% off first 3 months of Pro" or "Lifetime deal for early supporters." Creates urgency and converts PH traffic to paid users. Rezi did this successfully. | Low | Stripe coupon code, time-limited. Landing page banner. |
| **Community engagement prep** | Engage on PH, Reddit (r/SideProject, r/SaaS, r/resumes), IndieHackers at least 4 weeks before launch. Build relationships, not just broadcast. | Low | Community activity, not code. |
| **Video walkthrough (60-90 seconds)** | YouTube video showing the product in action. PH supports YouTube links in gallery. Video explains transparent AI approach in 90 seconds. | Medium | Screen recording + narration. Upload to YouTube. |

**Confidence:** MEDIUM -- Conversion optimization tactics are well-established in SaaS, but specific effectiveness for THIS product is untested. Recommended to implement the low-complexity items and A/B test later.

---

## Anti-Features

Features to deliberately NOT build for v2.0. Common mistakes that waste time or harm the product.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Custom billing UI (payment forms, invoice views, card management)** | Massive security liability (PCI compliance), months of engineering. Stripe Checkout and Customer Portal handle all of this out of the box, are battle-tested, and maintain PCI compliance automatically. | Use Stripe Checkout (hosted) for payments. Use Stripe Customer Portal for subscription management. Zero custom billing UI. |
| **Free trial with credit card upfront** | Job seekers are risk-averse and budget-conscious. Requiring a card upfront for a "free" trial is the #1 dark pattern complaint in resume builder reviews. Zety and ResumeGenius are heavily criticized for this. Opt-out trials convert at 48.8% but generate massive negative sentiment. | True freemium: free tier is actually free, forever, no card needed. Pro requires payment at checkout. Transparent. |
| **Usage-based pricing (per download, per AI call)** | Creates friction at the moment of delivery. "Pay per download" makes users hesitate to export. Per-AI-call pricing makes users afraid to experiment with the AI. Both reduce engagement and perceived value. | Flat subscription: $9/mo or $69/yr for unlimited everything in Pro. Simple, predictable, no anxiety. |
| **Multiple pricing tiers (Free / Basic / Pro / Enterprise)** | Complexity without evidence of need. Two-tier (Free + Pro) is sufficient for launch. Adding tiers before understanding conversion patterns is premature optimization. | Two tiers only: Free and Pro. Revisit tiering after 6 months of data. |
| **Lifetime deal as primary offering** | LTD buyers have lower engagement and provide no recurring revenue. Rezi's LTV is ~3 months of Pro ($29/mo) which means LTDs at $149 are barely break-even. LTDs can be a PH launch promotion but should not be the default. | Offer LTD only as time-limited PH launch special, if at all. Primary pricing is subscription. |
| **Interactive product demo on landing page** | Engineering-heavy (embed the actual builder? create a demo mode?). Static mockup/screenshot communicates value 90% as effectively at 10% of the effort. 2026 trend says "show the product" but a screenshot does this. | Static CV mockup in hero. Screen recording video in gallery for PH. No interactive demo. |
| **OAuth / social login for v2.0** | Already decided: email auth works fine. Adding Google/LinkedIn OAuth adds complexity (callback URLs, provider configuration, edge cases) without clear conversion lift. Users already sign up with email. | Keep email-only auth. Revisit OAuth post-launch if signup friction is measurable. |
| **Onboarding flow in v2.0** | Already deferred in PROJECT.md. Onboarding improves retention but does not directly impact monetization. Ship payments and landing page first. | Defer to post-launch. Onboarding is a retention play, not a conversion play. |
| **A/B testing infrastructure** | Premature optimization. Need traffic first before testing. Building split testing before launch is engineering theater. | Launch, measure, then decide what to test. Manual changes are fine at early stage. |
| **Coupon/discount code system** | Beyond what Stripe provides natively. Stripe coupons and promotion codes cover PH launch deals and any future discounts without custom code. | Use Stripe's built-in coupon and promotion code features. No custom discount engine. |
| **Referral / affiliate program** | Complex to build, requires tracking, payout management, fraud prevention. Premature before product-market fit is validated. | Defer entirely. If word-of-mouth is strong, revisit in 6+ months. |
| **In-app notification system for billing** | Toast notifications for "subscription renewed" or "payment failed" require a notification infrastructure. Stripe sends transactional emails natively for all billing events. | Let Stripe handle billing communications via email. Add in-app billing status indicator only (badge on settings page). |
| **ATS scoring in v2.0** | Deferred in PROJECT.md. High complexity, not needed for monetization launch. The AI features already shipped (bullet improvement, JD tailoring, quality checks) are the conversion triggers. ATS scoring is a retention/engagement play. | Defer to post-launch milestone. Current AI features are sufficient Pro-tier value. |

**Confidence:** HIGH -- Anti-features are based on documented competitor mistakes, Stripe's own best-practices documentation, and project scope decisions already made in PROJECT.md.

---

## Feature Dependencies for v2.0

```
Stripe Infrastructure (must be first):
  Stripe Account + Product/Price Setup (Dashboard)
    -> Checkout Session Endpoint (FastAPI)
      -> Webhook Endpoint (FastAPI, signature verification)
        -> Subscription Status in DB (Alembic migration)
          -> Stripe Customer Portal Endpoint (FastAPI)

Tier Gating (requires Stripe infra):
  Subscription Status in DB
    -> Backend Tier Middleware (FastAPI dependency)
      -> CV count limit enforcement (1 CV for free)
      -> Template tier filtering (basic vs pro templates)
      -> Export format gating (PDF free, DOCX pro)
      -> AI endpoint gating (all AI = pro only)
    -> Frontend Feature Gating
      -> FeatureGate wrapper component
      -> useFeatureAccess hook
      -> Upgrade prompt modal/drawer
      -> Template tier badges in catalog

Landing Page (parallel with Stripe work):
  Landing Page Route (public, unauthenticated)
    -> Hero Section (headline, subheading, CTA, CV mockup)
    -> Features Section (3-5 cards)
    -> Pricing Section (Free vs Pro table)
    -> Social Proof Section (placeholder for metrics)
    -> FAQ Section
    -> Footer with legal links

Additional Templates (parallel):
  Existing Template System
    -> 3-5 New Template Configs (with tier: "pro" field)
    -> Template Tier Badge UI

Product Hunt Prep (parallel, non-code):
  Design Assets (thumbnail 240x240, gallery 1270x760)
  Copywriting (tagline, maker comment, first comment)
  "Coming Soon" Page Setup (producthunt.com)
  Community Engagement (Reddit, IndieHackers, PH)
  OG Meta Tags on Landing Page
```

### Critical Path

**Stripe -> DB schema -> Tier middleware -> Gating UI**

This is the longest dependency chain and must be built first. Landing page can be developed in parallel.

### Parallel Tracks

These can be developed independently:
- **Landing page** (no dependency on Stripe -- just needs to link to signup)
- **Additional templates** (no dependency on payments -- just add tier metadata)
- **PH assets and community work** (non-code, can start immediately)

---

## Free vs Pro Tier Matrix

Based on competitor analysis, conversion psychology research, and margin protection:

| Feature | Free Tier | Pro Tier ($9/mo or $69/yr) | Rationale |
|---------|-----------|---------------------------|-----------|
| **CV creation** | 1 CV | Unlimited | FlowCV model. 1 CV = full experience. Multiple CVs = natural upgrade trigger for active job seekers. |
| **Builder features** | All (steps, reorder, hide, rename, undo/redo) | All | Never gate the core building experience. User must feel full value before hitting limit. |
| **Templates** | 3-4 basic/corporate | All 11-13 (including new Pro templates) | Visual differentiation. Free templates are functional but plain. Pro templates are polished and modern. |
| **Template customization** | Full (fonts, colors, spacing) | Full | Customization makes the free CV feel personal. Gating this creates frustration, not conversion. |
| **Live preview** | Full | Full | Core UX. Gating preview is hostile. |
| **PDF export** | Unlimited, no watermark | Unlimited, no watermark | This is critical. Gating PDF export is the #1 dark pattern complaint. Free PDF = trust = retention = eventual conversion. |
| **DOCX export** | Blocked | Unlimited | Power-user feature. Users who need DOCX are applying to roles that require it -- higher intent, higher willingness to pay. |
| **AI bullet improvement** | Blocked | Unlimited (2-3 options, tone control) | AI has real per-call cost (GPT-4o-mini). Also the strongest "taste of what you're missing" upgrade trigger. |
| **AI JD tailoring** | Blocked | Unlimited | Same rationale as AI bullets. High cost, high value. |
| **AI quality checks** | Blocked | Unlimited | Same rationale. All AI behind Pro. |
| **CV import** | Full | Full | Import is an acquisition feature. Let free users import existing CV, experience full value, then want AI to improve it. |
| **Autosave** | Full | Full | Hygiene feature. Gating autosave would be hostile. |
| **Smart file naming** | Full | Full | Trivial cost, good UX for everyone. |

### Conversion Flow Psychology

```
Free user signs up -> Builds CV with guided flow -> Sees live preview ->
Chooses from 3-4 basic templates -> Customizes fonts/colors ->
Exports PDF (free, no watermark!) -> Applies to jobs

THEN, when they need:
  - A second CV for a different role -> "Upgrade to Pro for unlimited CVs"
  - A better template they saw in catalog -> "This is a Pro template"
  - AI help with bullet points -> "Upgrade to unlock AI suggestions"
  - DOCX format -> "Upgrade to Pro for Word export"
  - JD tailoring -> "Paste your job description -- available with Pro"
```

**Key principle:** Let users complete one full CV and export it for free. The conversion happens on the SECOND use, not the first. This is the FlowCV model and it generates 4.9/5 Trustpilot ratings while still converting to paid.

**Confidence:** HIGH -- This tier structure is validated by multiple competitor models (FlowCV, Rezi, Teal) and aligns with freemium conversion research showing 2-5% base conversion rates.

---

## Product Hunt Launch Features Checklist

Based on analysis of successful resume builder PH launches (Rezi: 3 launches with 200-400+ upvotes, ResumeMaker.Online: #1 Product of the Day, HyreSnap: #1 Product of the Month):

### Must Have for Launch Day

| Item | Status | Notes |
|------|--------|-------|
| Working product with free tier | Must ship | Users who click through from PH must be able to sign up and build a CV immediately |
| Landing page live | Must ship | PH traffic lands here first |
| Stripe payments working | Must ship | PH users who want Pro can convert immediately |
| Thumbnail (240x240) | Must create | Logo or product icon. GIF optional but not required for success. |
| Gallery images (2+, 1270x760) | Must create | First image = social sharing preview. Show: builder UI, template catalog, AI suggestions, exported PDF. |
| Tagline (< 60 chars) | Must write | "ATS-optimized CV builder with transparent AI assistance" (54 chars) or similar |
| Maker comment | Must write | Personal story: why you built this, what makes it different (transparent AI, honest free tier) |
| OG meta tags on landing page | Must ship | og:image, og:title, og:description for link previews |

### Nice to Have for Launch Day

| Item | Priority | Notes |
|------|----------|-------|
| YouTube demo video (60-90s) | High | Screen recording showing: build CV -> AI improve -> export. PH supports YouTube in gallery. |
| PH-exclusive deal | Medium | "50% off first 3 months" via Stripe coupon. Creates urgency. |
| Email capture on landing page | Medium | Capture visitors not ready to sign up. Target: 1,000+ emails from PH traffic. |
| Pre-launch followers on PH | High | Set up "Coming Soon" page 2-4 weeks before. More followers = better ranking. |
| Community engagement (Reddit, IH) | High | r/resumes, r/SaaS, r/SideProject posts 2-4 weeks before. Share progress, not just launch. |

### Key PH Launch Metrics to Expect

| Metric | Realistic Target | Optimistic Target | Source |
|--------|-----------------|-------------------|--------|
| Upvotes | 100-200 | 400+ | Rezi launch data |
| Signups from PH | 500-1,000 | 3,000+ | Loom-class outlier data |
| Email captures | 200-500 | 1,000+ | Demand Curve benchmarks |
| Free-to-Pro conversion (30 day) | 2-5% of signups | 8-15% | SaaS freemium benchmarks |
| First month MRR | $90-450 | $1,000+ | Based on 2-5% of 1,000 signups at $9/mo |

**Confidence:** MEDIUM -- Launch metrics are highly variable. Rezi data and general SaaS benchmarks provide ranges, but individual results depend heavily on execution, timing, and audience building.

---

## SaaS Metrics to Expect (Resume Builder Vertical)

| Metric | Industry Benchmark | Resume Builder Specific | Notes |
|--------|-------------------|------------------------|-------|
| **Monthly churn** | 3-5% (SMB SaaS) | ~16% (Rezi reported) | Resume builders face inherent high churn because users need CVs temporarily. Annual plans are critical mitigation. |
| **Freemium-to-paid** | 2-5% (typical), 8-15% (top) | Expect 2-4% initially | Resume builders skew lower due to one-time use pattern. |
| **LTV (monthly sub)** | 3-5 months avg | ~3 months (Rezi data) | At $9/mo, expect ~$27 LTV for monthly. Annual plans increase this to $69. |
| **LTV:CAC target** | 3:1 minimum | 3:1+ | CAC from Product Hunt is essentially $0 (organic). This is the advantage of PH launch. |
| **Annual vs monthly split** | 30-50% annual | Target 40%+ annual | Push annual pricing. 36% discount ($69/yr vs $108/yr) is standard. |

**Key insight:** Resume builder churn is inherently high because the product solves a temporary need. Mitigation strategies for later milestones: cover letter builder, interview prep, job tracking, LinkedIn optimization -- expand the product beyond just resume creation.

---

## MVP Recommendation for v2.0

### Phase 1: Stripe + Tier Gating (build first)

Ship these before anything else -- they are the revenue infrastructure:

1. **Stripe Checkout integration** -- create products/prices in Dashboard, checkout session endpoint, webhook handler
2. **Subscription status in DB** -- new table/columns, Alembic migration
3. **Backend tier middleware** -- FastAPI dependency that checks subscription status
4. **Tier enforcement on endpoints** -- CV limit (1 free), template filtering, DOCX gate, AI gates
5. **Frontend FeatureGate component** -- wrapper + hook for conditional rendering
6. **Upgrade prompt UI** -- modal/drawer shown when free user hits a gate
7. **Stripe Customer Portal** -- one endpoint, self-service billing management

### Phase 2: Landing Page (can parallel with Phase 1)

8. **Public landing page** -- hero, features, pricing, social proof, FAQ
9. **Static CV mockup** -- screenshot of a polished CV in the builder
10. **Pricing comparison table** -- Free vs Pro, transparent
11. **OG meta tags** -- for social sharing and PH link previews
12. **Mobile responsive** -- 60% of PH traffic is mobile

### Phase 3: Templates + Polish (after Phase 1)

13. **3-5 new Pro-exclusive templates** -- new template configs with `tier: "pro"`
14. **Template tier badges** -- "Pro" badge in template catalog for gated templates
15. **Graceful downgrade handling** -- expired Pro users keep data, lose Pro features

### Phase 4: Product Hunt Launch Prep (non-code, parallel)

16. **PH assets** -- thumbnail, gallery images, tagline, maker comment
17. **"Coming Soon" page** -- set up on PH, collect followers
18. **Community engagement** -- Reddit, IndieHackers, PH discussions
19. **Optional: YouTube demo video**
20. **Optional: PH-exclusive discount coupon via Stripe**

### Defer to Post-v2.0

- Onboarding flow (retention play, not conversion play)
- ATS scoring feature (engagement play, already have AI features for Pro value)
- OAuth / social login (no evidence of signup friction)
- Email marketing / drip campaigns (need users first)
- A/B testing (need traffic first)
- Referral program (premature)
- Cover letter builder (separate product)

---

## Sources

### Stripe Integration
- [Stripe Official: Build Subscriptions](https://docs.stripe.com/billing/subscriptions/build-subscriptions) -- HIGH confidence
- [Stripe Official: Subscription Webhooks](https://docs.stripe.com/billing/subscriptions/webhooks) -- HIGH confidence
- [Stripe Official: Customer Portal](https://docs.stripe.com/customer-management) -- HIGH confidence
- [Stripe Official: Configure Customer Portal](https://docs.stripe.com/customer-management/configure-portal) -- HIGH confidence
- [Stripe Official: Cancel Subscriptions](https://docs.stripe.com/billing/subscriptions/cancel) -- HIGH confidence
- [Stripe Official: Scheduled Downgrades in Portal](https://docs.stripe.com/changelog/acacia/2024-10-28/customer-portal-schedule-downgrades) -- HIGH confidence
- [FastSaaS: FastAPI Stripe Integration Tutorial (2025)](https://www.fast-saas.com/blog/fastapi-stripe-integration/) -- MEDIUM confidence
- [Medium: Stripe Subscriptions with Supabase, Next.js, and FastAPI](https://medium.com/@ojasskapre/implementing-stripe-subscriptions-with-supabase-next-js-and-fastapi-666e1aada1b5) -- MEDIUM confidence
- [Medium: Stripe Python Module Explained (Nov 2025)](https://tariyekorogha.medium.com/i-figured-out-stripes-python-module-so-you-wouldn-t-have-to-d1ab197a6b61) -- MEDIUM confidence

### Pricing & Tier Gating
- [Local AI Master: Resume SaaS Pricing Strategy (2025)](https://localaimaster.com/blog/resume-saas-pricing-strategy) -- MEDIUM confidence
- [DEV Community: Feature Gating Freemium SaaS](https://dev.to/aniefon_umanah_ac5f21311c/feature-gating-how-we-built-a-freemium-saas-without-duplicating-components-1lo6) -- MEDIUM confidence
- [Orb: What is Feature Gating (2025)](https://www.withorb.com/blog/feature-gating) -- MEDIUM confidence
- [Demogo: Feature Gating Strategies for Freemium](https://demogo.com/2025/06/25/feature-gating-strategies-for-your-saas-freemium-model-to-boost-conversions/) -- MEDIUM confidence
- [First Page Sage: SaaS Freemium Conversion Rates (2026)](https://firstpagesage.com/seo-blog/saas-freemium-conversion-rates/) -- MEDIUM confidence
- [Userpilot: SaaS Average Conversion Rate](https://userpilot.com/blog/saas-average-conversion-rate/) -- MEDIUM confidence

### Competitor Pricing Models
- [FlowCV](https://flowcv.com/) -- 1 free CV, no watermark, Pro for multiple CVs
- [Rezi](https://www.rezi.ai/) -- 1 free resume, $29/mo Pro, $149 lifetime
- [Teal](https://www.tealhq.com/) -- Free core, $29/mo premium
- [Enhancv](https://enhancv.com/) -- $24.99/mo premium
- [Kickresume](https://www.kickresume.com/) -- Free limited, $7/mo annual
- [LaunchPedia: How Rezi Grew to $5M+ Revenue](https://launchpedia.co/rezi-growth-strategy/) -- MEDIUM confidence

### Landing Page
- [KlientBoost: 51 High-Converting SaaS Landing Pages (2025)](https://www.klientboost.com/landing-pages/saas-landing-page/) -- MEDIUM confidence
- [SaaSFrame: 10 SaaS Landing Page Trends for 2026](https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples) -- MEDIUM confidence
- [Unbounce: 27 Best SaaS Landing Pages](https://unbounce.com/conversion-rate-optimization/the-state-of-saas-landing-pages/) -- MEDIUM confidence
- [ALF Design Group: SaaS Hero Section Best Practices](https://www.alfdesigngroup.com/post/saas-hero-section-best-practices) -- MEDIUM confidence

### Product Hunt
- [Product Hunt: Preparing for Launch (Official)](https://www.producthunt.com/launch/preparing-for-launch) -- HIGH confidence
- [Product Hunt Help: How to Post a Product](https://help.producthunt.com/en/articles/479557-how-to-post-a-product) -- HIGH confidence
- [Demand Curve: In-Depth PH Launch Guide](https://www.demandcurve.com/playbooks/product-hunt-launch) -- MEDIUM confidence
- [Key-G: 47-Step PH Launch Checklist (2025)](https://key-g.com/blog/product-hunt-launch-checklist-47-steps-to-rank-no-1-in-2025/) -- MEDIUM confidence
- [Hackmamba: How to Launch on PH in 2026](https://hackmamba.io/developer-marketing/how-to-launch-on-product-hunt/) -- MEDIUM confidence
- [Awesome Directories: PH Launch Strategy 2025 (Algorithm Changes)](https://awesome-directories.com/blog/product-hunt-launch-guide-2025-algorithm-changes/) -- MEDIUM confidence
- [Starter Story: ResumeMaker.Online Growth Story](https://www.starterstory.com/stories/resumemaker-online) -- MEDIUM confidence

### SaaS Metrics
- [Vena: 2025 SaaS Churn Rate Benchmarks](https://www.venasolutions.com/blog/saas-churn-rate) -- MEDIUM confidence
- [Vitally: B2B SaaS Churn Benchmarks 2025](https://www.vitally.io/post/saas-churn-benchmarks) -- MEDIUM confidence
- [ProductLed: PLG Benchmarks](https://productled.com/blog/product-led-growth-benchmarks) -- MEDIUM confidence
