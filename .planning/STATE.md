# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF -- in one session, without friction.
**Current focus:** Milestone v2.0 -- Monetization & Launch Readiness

## Current Position

Phase: Not started (defining requirements)
Plan: --
Status: Defining requirements for v2.0
Last activity: 2026-02-02 -- Milestone v2.0 started

Progress: Milestone v2.0 -- requirements phase

## Performance Metrics

**Velocity (from v1.0):**
- Total plans completed: 14
- Average duration: 6.2min
- Total execution time: ~86min

**By Phase (v1.0):**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 4/4 | 20min | 5min |
| 02-authentication | 2/2 | 10min | 5min |
| 03-core-cv-builder | 3/3 | 11min | 3.7min |
| 04-builder-interactions | 2/2 | 8min | 4min |
| 05-templates-preview | 3/3 | 37min | 12.3min |

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [v2.0]: Stripe for payments -- industry standard, handles PCI
- [v2.0]: Free tier = 1 CV, basic templates, PDF only, no AI
- [v2.0]: Pro tier = $9/mo or $69/yr, unlimited everything
- [v2.0]: ATS-focused landing page messaging (77% ATS anxiety stat)
- [v2.0]: Static hero mockup, not interactive demo
- [Roadmap]: 11 phases derived from 36 requirements at comprehensive depth
- [01-01]: TailwindCSS 4 uses @import/@theme inline syntax (no tailwind.config.ts)
- [01-01]: shadcn/ui New York style with Neutral base, oklch color system
- [01-02]: psycopg3 with postgresql+psycopg:// driver string (not psycopg2)
- [01-02]: UUID primary keys for users and cvs tables
- [01-02]: JSON columns for CV content and section_order (flexible schema)
- [02-01]: 7-day token expiry, no refresh tokens for V1
- [02-02]: Token stored in localStorage (V1 simplicity; httpOnly cookies can upgrade later)
- [03-02]: CVContent type in dedicated cv-types.ts as single source of truth for CV data structure
- [05-01]: Templates are data config objects, not React components -- single CVRenderer reads config
- [05-01]: System fonts only via ATS_SAFE_FONTS whitelist

### Pending Todos

None yet.

### Blockers/Concerns

- [01-04]: Railway deployment not verified -- user needs to manually deploy via Railway dashboard
- [01-02]: Docker not available in dev environment -- user must run `docker compose up -d db && cd backend && alembic upgrade head` before first use
- [04-01]: Alembic migration 002 (section_meta) needs to be applied when database is available
- [05-02]: Alembic migration 003 (template_customization) needs to be applied when database is available
- [Research]: OpenAI EU data residency only covers data at rest, not inference -- monitor

## Session Continuity

Last session: 2026-02-02
Stopped at: Milestone v2.0 initialization -- defining requirements
Resume file: None
