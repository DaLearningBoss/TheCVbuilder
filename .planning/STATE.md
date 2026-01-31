# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-29)

**Core value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF -- in one session, without friction.
**Current focus:** Phase 3 (Core CV Builder) in progress

## Current Position

Phase: 3 of 11 (Core CV Builder)
Plan: 2 of 3 in current phase
Status: In progress
Last activity: 2026-01-31 -- Completed 03-02-PLAN.md (CV Builder Wizard UI)

Progress: [████████░░] ~21% (Phase 1 + Phase 2 + 03-01 + 03-02 complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 8
- Average duration: 4min
- Total execution time: ~37min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 4/4 | 20min | 5min |
| 02-authentication | 2/2 | 10min | 5min |
| 03-core-cv-builder | 2/3 | 7min | 3.5min |

**Recent Trend:**
- Last 5 plans: 02-01 (6min), 02-02 (4min), 03-01 (2min), 03-02 (5min)
- Trend: Accelerating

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
- [02-01]: UUID string-to-object conversion in get_current_user for cross-DB compatibility
- [02-01]: Email normalized to lowercase on register and login for case-insensitive matching
- [02-01]: Pydantic schemas inline in auth.py for V1 simplicity (not separate file)
- [02-01]: 7-day token expiry, no refresh tokens for V1
- [02-02]: AuthProvider wraps app in layout.tsx (client component boundary at provider level)
- [02-02]: Token stored in localStorage (V1 simplicity; httpOnly cookies can upgrade later)
- [02-02]: getMe() validates token on mount; invalid tokens auto-cleared
- [02-02]: Logout fires logoutUser() fire-and-forget for instant UX
- [02-02]: API error detail extracted from JSON response body for user-friendly messages
- [03-01]: Ownership check returns 404 (not 403) to avoid leaking CV existence to other users
- [03-01]: Pydantic schemas inline in cvs.py following auth.py pattern
- [03-01]: Partial update via model_dump(exclude_unset=True) for PUT endpoint
- [03-02]: CVContent type in dedicated cv-types.ts as single source of truth for CV data structure
- [03-02]: Section completion checks: personal needs name+email, experience needs company+title, skills needs 1 item
- [03-02]: All section forms use controlled inputs with onUpdate callback (autosave deferred to 03-03)
- [03-02]: Dynamic entries use crypto.randomUUID() for stable React keys

### Pending Todos

None yet.

### Blockers/Concerns

- [01-04]: Railway deployment not verified -- user needs to manually deploy via Railway dashboard
- [01-02]: Docker not available in dev environment -- user must run `docker compose up -d db && cd backend && alembic upgrade head` before first use
- [Research]: OpenAI EU data residency only covers data at rest, not inference -- monitor for Phase 7+
- [Research]: Font file licensing (Inter, Roboto, Source Sans Pro, Liberation Sans) needs verification before Phase 5

## Session Continuity

Last session: 2026-01-31
Stopped at: Completed 03-02-PLAN.md (CV Builder Wizard UI) -- Phase 3 in progress
Resume file: None
