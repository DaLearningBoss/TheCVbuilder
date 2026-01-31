---
phase: 04-builder-interactions
plan: 01
subsystem: ui
tags: [dnd-kit, drag-and-drop, section-management, react, tailwind]

# Dependency graph
requires:
  - phase: 03-core-cv-builder
    provides: Builder page with stepper, autosave hook, section forms, cv-types
provides:
  - SectionManager component with drag-and-drop reordering via @dnd-kit
  - Section hide/show toggle with visibility persistence
  - Section rename with custom label persistence
  - SectionMeta type system (hidden, customLabel per section)
  - Backend section_meta JSON column and API support
affects: [04-02-undo-redo, 05-templates-preview, 06-export]

# Tech tracking
tech-stack:
  added: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities", "@dnd-kit/modifiers"]
  patterns: [collapsible-panel-toggle, sortable-list-with-dnd-kit, inline-edit-with-escape-cancel]

key-files:
  created:
    - frontend/src/components/builder/section-manager.tsx
    - backend/alembic/versions/002_add_section_meta.py
  modified:
    - frontend/src/lib/cv-types.ts
    - frontend/src/lib/api.ts
    - frontend/src/components/builder/builder-stepper.tsx
    - frontend/src/app/builder/[cvId]/page.tsx
    - frontend/src/hooks/use-autosave.ts
    - backend/app/models/cv.py
    - backend/app/api/cvs.py
    - frontend/src/app/globals.css

key-decisions:
  - "@dnd-kit v6 stable packages (not v0.x @dnd-kit/react pre-release)"
  - "SectionMeta stored as JSON column alongside section_order for independent persistence"
  - "Collapsible Manage Sections panel -- collapsed shows simple step list, expanded shows DnD controls"
  - "visibleSections computed from sectionOrder filtered by hidden flag -- currentStep indexes into visible only"
  - "Empty customLabel or matching default label clears the custom label to avoid stale overrides"

patterns-established:
  - "Collapsible panel pattern: toggle between simple and advanced UI views"
  - "SortableRow with useSortable: reusable drag-and-drop list item pattern"
  - "Inline edit pattern: Pencil icon -> input field, Enter/blur confirms, Escape cancels"

# Metrics
duration: 5min
completed: 2026-01-31
---

# Phase 4 Plan 1: Section Management Summary

**Drag-and-drop section reordering, hide/show toggles, and inline rename via @dnd-kit with full autosave persistence**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-31T12:48:42Z
- **Completed:** 2026-01-31T12:53:56Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Installed @dnd-kit packages and built SectionManager component with drag-and-drop reordering
- Added section visibility toggles (Eye/EyeOff) that hide sections from step navigation
- Added inline rename with Pencil icon, input field, Enter/Escape/blur handling
- Extended backend with section_meta JSON column and API support for persistence
- Added SectionMeta type system with getSectionLabel helper function

## Task Commits

Each task was committed atomically:

1. **Task 1: Install @dnd-kit, add section metadata types, extend backend + API** - `94bd73e` (feat)
2. **Task 2: Build section manager with drag-and-drop reorder, hide/show, and rename** - `db96113` (feat)

## Files Created/Modified
- `frontend/src/components/builder/section-manager.tsx` - SectionManager component with DnD, visibility, rename
- `frontend/src/lib/cv-types.ts` - Added SectionMeta, SectionMetaMap, getSectionLabel
- `frontend/src/lib/api.ts` - Added section_meta to CVResponse and CVUpdatePayload
- `frontend/src/components/builder/builder-stepper.tsx` - Accepts sectionMeta, filters hidden sections, uses getSectionLabel
- `frontend/src/app/builder/[cvId]/page.tsx` - Integrated SectionManager, visibleSections navigation, sectionMeta state
- `frontend/src/hooks/use-autosave.ts` - Added sectionMeta to autosave payload and change detection
- `backend/app/models/cv.py` - Added section_meta JSON column
- `backend/app/api/cvs.py` - Added section_meta to CVUpdateRequest and CVResponse schemas
- `backend/alembic/versions/002_add_section_meta.py` - Alembic migration for section_meta column
- `frontend/src/app/globals.css` - Fixed @tailwindcss/typography import for Tailwind v4

## Decisions Made
- Used @dnd-kit v6 stable packages (core, sortable, utilities, modifiers) -- NOT the pre-release @dnd-kit/react v0.x
- SectionMeta stored as a separate JSON column (section_meta) alongside section_order for clean separation
- Collapsible "Manage Sections" panel: collapsed shows simple step list for clean UX, expanded shows full DnD controls
- visibleSections derived from sectionOrder filtered by hidden flag; currentStep indexes into visibleSections only
- Empty or default-matching customLabel clears the field to avoid stale overrides
- PointerSensor with 5px distance activation constraint to prevent accidental drags on click

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed @tailwindcss/typography import for Tailwind v4**
- **Found during:** Task 2 (production build verification)
- **Issue:** `@import "@tailwindcss/typography"` fails in Tailwind v4 because the plugin is JS-only (no CSS entry point)
- **Fix:** Changed to `@plugin "@tailwindcss/typography"` which is the correct Tailwind v4 directive for JS plugins
- **Files modified:** frontend/src/app/globals.css
- **Verification:** `npm run build` succeeds
- **Committed in:** db96113 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Pre-existing build issue fixed. No scope creep.

## Issues Encountered
- Alembic migration generated manually (not via autogenerate) because database/Docker is not running in dev environment. Migration file needs to be applied with `alembic upgrade head` when database is available.

## User Setup Required
None - no external service configuration required. Migration 002 will be applied automatically on next backend startup (backend Dockerfile runs migrations on startup).

## Next Phase Readiness
- Section management complete, ready for 04-02 (undo/redo system)
- All section state (order, meta, content) flows through autosave -- undo/redo can hook into state changes
- Alembic migration 002 needs to be applied when database is available

---
*Phase: 04-builder-interactions*
*Completed: 2026-01-31*
