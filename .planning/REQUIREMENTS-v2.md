# Requirements: TheCVbuilder v2.0

**Defined:** 2026-02-02
**Core Value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF — in one session, without friction.
**Milestone:** v2.0 Monetization & Launch Readiness

## v2.0 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Stripe Payments

- [ ] **PAY-01**: User can subscribe to Pro plan via Stripe Checkout ($9/mo or $69/yr)
- [ ] **PAY-02**: System processes Stripe webhooks to update subscription status in database
- [ ] **PAY-03**: User can manage billing (update payment, view invoices, cancel) via Stripe Customer Portal
- [ ] **PAY-04**: When user cancels, they keep Pro access until billing period ends
- [ ] **PAY-05**: System stores subscription status (tier, Stripe customer ID, period end) in database

### Tier Gating - Backend

- [ ] **GATE-01**: Free users are limited to 1 CV (blocked from creating more)
- [ ] **GATE-02**: Free users can only access basic templates (3-4 of 11+)
- [ ] **GATE-03**: Free users cannot export DOCX (PDF only)
- [ ] **GATE-04**: Free users cannot use AI features (bullet improvement, JD tailoring, quality checks)
- [ ] **GATE-05**: Backend enforces tier limits on all relevant API endpoints

### Tier Gating - Frontend

- [ ] **GATE-06**: Frontend shows user's current tier and upgrade prompts at feature boundaries
- [ ] **GATE-07**: When free user hits a gate, they see what they're missing with clear upgrade CTA
- [ ] **GATE-08**: Pro templates show "Pro" badge in template catalog; free users can see but not select
- [ ] **GATE-09**: When Pro expires, user keeps existing CVs (read-only beyond free limit) but loses Pro features

### Landing Page

- [ ] **LAND-01**: Public landing page loads without authentication
- [ ] **LAND-02**: Hero section shows value proposition with ATS-focused headline and static CV mockup
- [ ] **LAND-03**: Features section highlights key capabilities (AI assistance, ATS optimization, PDF+DOCX)
- [ ] **LAND-04**: Pricing section shows Free vs Pro comparison table
- [ ] **LAND-05**: Landing page is mobile responsive (works on all screen sizes)
- [ ] **LAND-06**: Landing page has OG meta tags for social sharing (og:image, og:title, og:description)

### Templates

- [ ] **TMPL-01**: 3-5 new Pro-exclusive ATS-safe templates added to catalog
- [ ] **TMPL-02**: Templates have tier metadata (free vs pro) and catalog shows tier badges

### Product Hunt Readiness

- [ ] **PH-01**: Product Hunt assets created (240x240 thumbnail, 1270x760 gallery images)
- [ ] **PH-02**: Product Hunt tagline and maker comment written
- [ ] **PH-03**: Railway configured for traffic spike (horizontal scaling, landing page caching)
- [ ] **PH-04**: "Coming Soon" page set up on Product Hunt to collect followers

## Future Requirements

Deferred to post-v2.0. Tracked but not in current roadmap.

### Retention & Engagement

- **RET-01**: Onboarding flow with career stage, industry, region questions
- **RET-02**: AI-powered ATS scoring with breakdown
- **RET-03**: Email drip campaigns for engagement

### Authentication

- **AUTH-04**: OAuth login (Google, LinkedIn)
- **AUTH-05**: Magic link (passwordless) login

### Advanced Features

- **ADV-01**: A/B testing infrastructure
- **ADV-02**: Referral program
- **ADV-03**: Cover letter builder

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Custom billing UI (payment forms, invoice views) | Stripe Checkout + Customer Portal handles this. PCI compliance burden avoided. |
| Free trial with credit card upfront | Dark pattern. Job seekers are risk-averse. True freemium is better. |
| Usage-based pricing | Creates friction at delivery. Flat subscription is simpler. |
| Multiple pricing tiers (Basic/Pro/Enterprise) | Two tiers (Free + Pro) sufficient for launch. |
| Lifetime deals as primary offering | Low LTV, no recurring revenue. Only as time-limited PH promo if at all. |
| Interactive product demo on landing page | Static mockup communicates value at 10% of effort. |
| OAuth login | Email auth works fine. No evidence of signup friction. |
| Onboarding flow | Retention play, not conversion play. Defer to post-launch. |
| ATS scoring feature | Already have AI features for Pro value. Defer to post-launch. |
| Email marketing platform | Need users first. |
| A/B testing | Need traffic first. |
| Referral/affiliate program | Premature before PMF validated. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PAY-01 | Phase 12 | Pending |
| PAY-02 | Phase 12 | Pending |
| PAY-03 | Phase 12 | Pending |
| PAY-04 | Phase 12 | Pending |
| PAY-05 | Phase 12 | Pending |
| GATE-01 | Phase 13 | Pending |
| GATE-02 | Phase 13 | Pending |
| GATE-03 | Phase 13 | Pending |
| GATE-04 | Phase 13 | Pending |
| GATE-05 | Phase 13 | Pending |
| GATE-06 | Phase 14 | Pending |
| GATE-07 | Phase 14 | Pending |
| GATE-08 | Phase 14 | Pending |
| GATE-09 | Phase 14 | Pending |
| LAND-01 | Phase 15 | Pending |
| LAND-02 | Phase 15 | Pending |
| LAND-03 | Phase 15 | Pending |
| LAND-04 | Phase 15 | Pending |
| LAND-05 | Phase 15 | Pending |
| LAND-06 | Phase 15 | Pending |
| TMPL-01 | Phase 16 | Pending |
| TMPL-02 | Phase 16 | Pending |
| PH-01 | Phase 17 | Pending |
| PH-02 | Phase 17 | Pending |
| PH-03 | Phase 17 | Pending |
| PH-04 | Phase 17 | Pending |

**Coverage:**
- v2.0 requirements: 26 total
- Mapped to phases: 26
- Unmapped: 0

---
*Requirements defined: 2026-02-02*
*Last updated: 2026-02-03 after roadmap creation*
