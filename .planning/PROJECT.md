# TheCVbuilder

## What This Is

A web application that helps professionals create CVs that pass ATS filters and impress human recruiters. Users build CVs through a guided step-by-step flow, get AI assistance to improve bullet points and match job descriptions, check ATS compatibility in real-time, and export to PDF and DOCX. The product is AI-assisted, not AI-overwritten — the human stays in control.

## Core Value

A user can create a professional, ATS-optimized CV and export it as a clean PDF — in one session, without friction.

## Requirements

### Validated

- [x] Step-by-step CV builder (personal details, summary, experience, education, skills, certifications, projects) — Phase 3
- [x] Sections can be reordered, hidden, or renamed — Phase 4
- [x] Inline editing with markdown input for bullet points — Phase 3
- [x] Progress indicator showing completion — Phase 3
- [x] Undo/redo support — Phase 4
- [x] Autosave (never lose work) — Phase 3
- [x] Local storage as backup/fallback for unsaved work — Phase 3
- [x] Simple auth (email signup) for CV persistence — Phase 2
- [x] 8+ templates across categories (corporate, technical, creative, executive) — Phase 5
- [x] Template customization (ATS-safe fonts, spacing/margins, accent color, section order) — Phase 5
- [x] No two-column layouts, no graphics/icons, no tables (ATS constraints) — Phase 5
- [x] Split-screen preview: HTML approximation live — Phase 5
- [x] PDF export (server-side via ReportLab, print-safe, embedded fonts) — built outside roadmap
- [x] DOCX export (editable, maintains formatting, ATS-compatible) — built outside roadmap
- [x] AI bullet point improvement (2-3 options per rewrite, accept/reject) — built outside roadmap
- [x] AI tone control (conservative, modern, executive) — built outside roadmap
- [x] AI role-based tailoring (paste job description, get keyword suggestions) — built outside roadmap
- [x] AI quality checks (weak language, cliches, gaps, inconsistent dates) — built outside roadmap
- [x] Multi-CV management (create, duplicate, label by target role) — built outside roadmap
- [x] CV import from text/PDF/DOCX with AI parsing — built outside roadmap

### Active

- [ ] Stripe checkout + subscription management ($9/mo or $69/yr)
- [ ] Free vs Pro tier gating (free: 1 CV, basic templates, PDF only; Pro: unlimited)
- [ ] ATS-focused landing page with static CV hero mockup
- [ ] 3-5 additional polished templates
- [ ] Tier-aware middleware (backend enforces limits, frontend shows upgrade prompts)

### Out of Scope

- Version history / side-by-side compare — deferred
- LinkedIn import/export — API complexity, changes frequently
- Cover letter builder — separate product
- Portfolio/creative CV layouts — deferred
- Team/recruiter features — different product
- Mobile app — responsive web is enough
- Job board integrations — not this milestone
- Interview prep features — not this milestone
- CV review by humans — upsell, not this milestone
- Multi-language CV generation — not this milestone
- Video CV / interactive elements — not this milestone
- OAuth (Google, LinkedIn) — not this milestone
- Magic link auth — not this milestone
- Shareable CV links with analytics — deferred
- Onboarding flow — deferred to post-launch
- AI-powered ATS scoring — deferred to post-launch
- Regional ATS rules — deferred to post-launch

## Current Milestone: v2.0 Monetization & Launch Readiness

**Goal:** Add Stripe payments, tier gating, a landing page, and polished templates so the product can launch and generate revenue.

**Target features:**
- Stripe Checkout + subscription management ($9/mo, $69/yr)
- Free/Pro tier enforcement (backend middleware + frontend upgrade prompts)
- Public landing page with ATS-focused messaging and static CV hero
- 3-5 additional polished ATS-safe templates
- Tier-aware feature gating throughout the app

## Context

**Target Users (priority order):**
1. Mid-career professionals — need polish and optimization
2. Career switchers — need help repositioning experience
3. Entry-level & students — need guidance on what to include
4. Freelancers & consultants — multiple roles, project-based work
5. Executives — expect premium feel, different CV conventions
6. Global users — different standards (US vs EU vs UK vs Asia)

**Product Philosophy:**
- AI-assisted, not AI-overwritten. Human stays in control.
- AI suggestions appear as options (2-3 rewrites), never auto-applied.
- Progressive disclosure — guide users step by step, don't overwhelm.
- Forgiving — undo/redo everywhere, autosave, nothing permanently deleted without confirmation.

**Edge Cases to Handle:**
- Employment gaps (detect, offer suggestions: freelance, education, projects)
- Career changers (emphasize transferable skills, custom section ordering)
- Freelance-heavy history (multiple concurrent roles, project-based entries)
- Multiple roles at same company (nested entries with different titles/dates)
- Very short experience (student templates, emphasize education/projects/skills)
- Very long experience (executive templates, trim to 2 pages, hide old roles)
- International norms (region selector affects photo guidance, section defaults, date formats)

**AI Integration Details:**
- All AI calls route through FastAPI backend to OpenAI
- Model: GPT-4o-mini (cost-effective for CV rewriting)
- Caching strategy: Cache generic improvements (action verb rewrites, cliche fixes), fresh calls for job-specific tailoring and ATS scoring against specific JDs
- Rate limiting to control costs
- Bullet improvement shows 2-3 rewrite options, user picks one or keeps original

**ATS Scoring Approach:**
- AI-powered (not rules engine) — OpenAI analyzes CV against ATS best practices
- When job description provided: keyword match analysis, gap detection
- Regional rule validation (US/EU/UK norms)
- Score breakdown: formatting, keywords, section naming, consistency

## Constraints

- **Tech Stack**: Next.js (frontend) + FastAPI (Python backend) + PostgreSQL + TailwindCSS
- **Hosting**: All on Railway (both services + database) — target <$200/month
- **PDF Generation**: ReportLab (Python) — server-side, template-based
- **DOCX Generation**: python-docx library
- **AI API**: OpenAI GPT-4o-mini via FastAPI proxy
- **Rich Text**: Markdown input for bullet points, rendered in preview
- **Preview**: HTML approximation (live) + exact PDF render on demand
- **Templates**: 8+ hardcoded templates at launch, no template builder
- **Data Residency**: EU data residency for EU users, US for others (GDPR + regional storage)
- **Performance**: Page load <2s, CV export <5s, autosave <500ms, AI suggestions <3s
- **Budget**: MVP budget $5K-$15K, infrastructure <$200/month

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Monetize in v2.0 | Product has enough features to charge. $9/mo or $69/yr Pro tier. | -- Pending |
| Email-only auth (no OAuth) | Simplest auth for V1. Google/LinkedIn OAuth deferred. | -- Pending |
| Next.js + FastAPI split | FastAPI handles AI, PDF gen, DOCX gen natively in Python. Next.js for fast frontend. | -- Pending |
| GPT-4o-mini over GPT-4o | Cost-effective for CV rewriting. Upgrade if quality insufficient. | -- Pending |
| ReportLab for PDF | Python-native, full control over layout. Template-based generation. | -- Pending |
| All Railway hosting | Simplifies deployment. Both services + DB on one platform. | -- Pending |
| Markdown for bullet editing | Clean input, no WYSIWYG bloat. Rendered in preview. | -- Pending |
| AI-powered ATS scoring | More flexible than rules engine. Can adapt to changing ATS practices. | -- Pending |
| 8+ templates hardcoded | Speed over flexibility. Template builder deferred. | -- Pending |
| Drop version history from V1 | Multi-CV yes, but version history adds complexity without core value. | -- Pending |
| EU data residency for EU users | Full GDPR compliance including data storage location. | -- Pending |
| Hybrid preview (HTML + PDF) | Fast editing with live HTML preview, exact PDF on demand. | -- Pending |
| Cache generic AI, fresh for JD-specific | Balance cost and quality. Generic improvements cacheable, job-specific needs fresh calls. | -- Pending |

| Stripe for payments | Industry standard, best docs, handles PCI compliance. | -- Pending |
| Free tier: 1 CV, basic templates, PDF only | Low enough to try, limited enough to convert. No AI on free. | -- Pending |
| ATS-focused landing page | 77% of job seekers have ATS anxiety. Strongest hook for the target market. | -- Pending |
| Static hero mockup (not interactive demo) | Fastest to build, gets the value across without complexity. | -- Pending |

---
*Last updated: 2026-02-02 after milestone v2.0 initialization*
