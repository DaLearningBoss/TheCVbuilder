# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-29)

**Core value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF -- in one session, without friction.
**Current focus:** Phase 1 Complete — ready for Phase 2

## Current Position

Phase: 1 of 11 (Foundation) — COMPLETE
Plan: 4 of 4 in current phase
Status: Complete (Railway deployment deferred)
Last activity: 2026-01-30 -- Completed Phase 1 (Foundation)

Progress: [█░░░░░░░░░] ~9% (Phase 1 complete; 10 phases remaining)

## Performance Metrics

**Velocity:**
- Total plans completed: 4
- Average duration: 5min
- Total execution time: ~20min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 4/4 | 20min | 5min |

**Recent Trend:**
- Last 5 plans: 01-01 (6min), 01-02 (7min), 01-03 (2min), 01-04 (5min)
- Trend: Stable -- infrastructure phase complete

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: 11 phases derived from 36 requirements at comprehensive depth
- [Roadmap]: Research recommends GPT-4.1-mini over GPT-4o-mini (superior instruction-following, $5-15/month difference)
- [Roadmap]: Research warns against NextAuth/Auth.js -- use FastAPI-issued JWTs with PyJWT + pwdlib/Argon2
- [01-01]: TailwindCSS 4 uses @import/@theme inline syntax (no tailwind.config.ts)
- [01-01]: shadcn/ui New York style with Neutral base, oklch color system
- [01-01]: Component path: frontend/src/components/ui/, utility: frontend/src/lib/utils.ts
- [01-02]: psycopg3 with postgresql+psycopg:// driver string (not psycopg2)
- [01-02]: UUID primary keys for users and cvs tables
- [01-02]: JSON columns for CV content and section_order (flexible schema)
- [01-02]: Manual Alembic migration; env.py overrides URL from pydantic-settings
- [01-03]: Direct CORS via FastAPI middleware (not Next.js API proxy) per research recommendation
- [01-03]: Generic typed apiClient<T> pattern for all future frontend-backend calls
- [01-03]: .env.local gitignored; api.ts has hardcoded fallback URL
- [01-04]: Multi-stage Docker build for frontend (Node 22 Alpine, standalone output)
- [01-04]: Backend Dockerfile runs Alembic migrations on startup
- [01-04]: Railway deployment deferred -- CLI auth not available in non-interactive session

### Pending Todos

None yet.

### Blockers/Concerns

- [01-04]: Railway deployment not verified -- user needs to manually deploy via Railway dashboard
- [01-02]: Docker not available in dev environment -- user must run `docker compose up -d db && cd backend && alembic upgrade head` before first use
- [Research]: OpenAI EU data residency only covers data at rest, not inference -- monitor for Phase 7+
- [Research]: Font file licensing (Inter, Roboto, Source Sans Pro, Liberation Sans) needs verification before Phase 5

## Session Continuity

Last session: 2026-01-30
Stopped at: Phase 1 complete, ready for Phase 2
Resume file: None
