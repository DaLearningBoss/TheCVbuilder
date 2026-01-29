# TheCVbuilder

## What This Is

A web application that helps professionals create CVs that pass ATS filters and impress human recruiters. Users build CVs through a guided step-by-step flow, get AI assistance to improve bullet points and match job descriptions, check ATS compatibility in real-time, and export to PDF and DOCX. The product is AI-assisted, not AI-overwritten — the human stays in control.

## Core Value

A user can create a professional, ATS-optimized CV and export it as a clean PDF — in one session, without friction.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Step-by-step CV builder (personal details, summary, experience, education, skills, certifications, projects)
- [ ] Sections can be reordered, hidden, or renamed
- [ ] Inline editing with markdown input for bullet points
- [ ] Progress indicator showing completion
- [ ] Undo/redo support
- [ ] Autosave (never lose work)
- [ ] AI bullet point improvement (2-3 options per rewrite, accept/reject)
- [ ] AI role-based tailoring (paste job description, get keyword suggestions)
- [ ] AI quality checks (weak language, cliches, gaps, inconsistent dates)
- [ ] AI tone control (conservative, modern, executive)
- [ ] AI-powered ATS scoring (0-100) with breakdown
- [ ] Regional ATS rules (US: no photo/age, EU: photo expected, UK: hybrid)
- [ ] 8+ templates across categories (corporate, technical, creative, executive)
- [ ] Template customization (ATS-safe fonts, spacing/margins, accent color, section order)
- [ ] No two-column layouts, no graphics/icons, no tables (ATS constraints)
- [ ] PDF export (server-side via ReportLab, print-safe, embedded fonts)
- [ ] DOCX export (editable, maintains formatting, ATS-compatible)
- [ ] Simple auth (email signup) for CV persistence
- [ ] Multi-CV management (create, duplicate, label by target role)
- [ ] Onboarding flow (career stage, industry, region) for personalized defaults
- [ ] Split-screen preview: HTML approximation live + "Preview as PDF" button for exact render
- [ ] Local storage as backup/fallback for unsaved work

### Out of Scope

- Payment tiers / Stripe integration — V1 is fully free, monetization comes later
- Version history / side-by-side compare — deferred to V2
- LinkedIn import/export — API complexity, changes frequently
- Cover letter builder — separate product
- Portfolio/creative CV layouts — maybe V2
- Team/recruiter features — different product
- Mobile app — responsive web is enough
- Job board integrations — not V1
- Interview prep features — not V1
- CV review by humans — upsell, not V1
- Multi-language CV generation — not V1
- Video CV / interactive elements — not V1
- OAuth (Google, LinkedIn) — not V1, email signup only
- Magic link auth — not V1
- Shareable CV links with analytics — V2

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
| No payments in V1 | Validate product-market fit before monetizing. All features free. | -- Pending |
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

---
*Last updated: 2026-01-29 after initialization*
