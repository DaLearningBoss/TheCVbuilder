# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-29)

**Core value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF -- in one session, without friction.
**Current focus:** Phase 5 (Templates & Preview) complete

## Current Position

Phase: 5 of 11 (Templates & Preview)
Plan: 3 of 3 in current phase
Status: Phase complete
Last activity: 2026-01-31 -- Completed 05-03-PLAN.md (Live Preview & Template Integration)

Progress: [██████████████████████████████████████░░] ~42% (Phase 1-5 complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 14
- Average duration: 6.2min
- Total execution time: ~86min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 4/4 | 20min | 5min |
| 02-authentication | 2/2 | 10min | 5min |
| 03-core-cv-builder | 3/3 | 11min | 3.7min |
| 04-builder-interactions | 2/2 | 8min | 4min |
| 05-templates-preview | 3/3 | 37min | 12.3min |

**Recent Trend:**
- Last 5 plans: 04-02 (3min), 05-01 (14min), 05-02 (15min), 05-03 (8min)
- Trend: 05-03 faster than 05-01/05-02 (integration vs new components)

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
- [03-03]: Autosave uses ref-based debounce (no lodash) -- zero new runtime deps for hooks
- [03-03]: localStorage backup throttled to 1s writes to avoid perf issues on rapid typing
- [03-03]: Markdown preview gated by regex /[*_`\[]/ -- only shows when markdown syntax present
- [03-03]: clearBackup called on every successful autosave to keep localStorage in sync
- [03-03]: Hooks directory established at frontend/src/hooks/
- [04-01]: @dnd-kit v6 stable packages (not v0.x @dnd-kit/react pre-release)
- [04-01]: SectionMeta stored as separate JSON column alongside section_order
- [04-01]: Collapsible "Manage Sections" panel -- collapsed shows simple step list, expanded shows DnD controls
- [04-01]: visibleSections computed from sectionOrder filtered by hidden flag; currentStep indexes into visible only
- [04-01]: PointerSensor with 5px distance constraint to prevent accidental drags on click
- [04-01]: Tailwind v4 uses @plugin for JS plugins, not @import (fixed @tailwindcss/typography)
- [04-02]: Ref-based undo/redo stacks (pastRef/futureRef/currentRef) avoid re-renders; only canUndo/canRedo are state
- [04-02]: structuredClone for deep-copying state snapshots to prevent reference mutation
- [04-02]: 1-second debounce threshold for content edit snapshots (coalesces rapid typing)
- [04-02]: isUndoRedoRef flag with setTimeout(0) reset prevents restored state from re-entering history stack
- [04-02]: Initial baseline pushed after CV load -- users can undo to last-saved state
- [05-01]: Templates are data config objects, not React components -- single CVRenderer reads config
- [05-01]: All template-driven styles use inline CSS (not Tailwind) for instant template switching
- [05-01]: System fonts only via ATS_SAFE_FONTS whitelist -- no web fonts, no custom font files (resolves font licensing concern)
- [05-01]: CSS gradient strings for template thumbnails -- no image assets needed
- [05-02]: Stylized thumbnail previews (gradient bg + mini page) instead of real CV renders for performance
- [05-02]: Spacing presets (Compact/Normal/Generous) instead of individual sliders for simpler UX
- [05-02]: Components fully controlled (no internal state) -- parent manages template_id and customization
- [05-03]: CSS transform scale-to-fit for preview panel (not iframe) -- lightweight, no cross-origin issues
- [05-03]: ResizeObserver for responsive scale recalculation in preview
- [05-03]: Custom slide-out drawer (no external UI library) with CSS transition
- [05-03]: UndoRedoState extended with templateId and templateCustomization for full undo/redo of template changes
- [05-03]: Mobile template access via header Palette button (preview hidden on mobile)

### Pending Todos

None yet.

### Blockers/Concerns

- [01-04]: Railway deployment not verified -- user needs to manually deploy via Railway dashboard
- [01-02]: Docker not available in dev environment -- user must run `docker compose up -d db && cd backend && alembic upgrade head` before first use
- [04-01]: Alembic migration 002 (section_meta) needs to be applied when database is available
- [05-02]: Alembic migration 003 (template_customization) needs to be applied when database is available
- [Research]: OpenAI EU data residency only covers data at rest, not inference -- monitor for Phase 7+
- [Research]: Font file licensing concern RESOLVED -- 05-01 uses only system fonts, no custom font files needed

## Session Continuity

Last session: 2026-01-31
Stopped at: Completed 05-03-PLAN.md (Live Preview & Template Integration) -- Phase 5 complete
Resume file: None
