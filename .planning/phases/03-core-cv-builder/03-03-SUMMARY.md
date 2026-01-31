---
phase: 03-core-cv-builder
plan: 03
subsystem: ui
tags: [react, autosave, localStorage, markdown, react-markdown, tailwindcss-typography, debounce]

# Dependency graph
requires:
  - phase: 03-core-cv-builder/03-01
    provides: "CV CRUD API (updateCV endpoint)"
  - phase: 03-core-cv-builder/03-02
    provides: "Builder wizard UI with section forms and controlled inputs"
provides:
  - "useAutosave hook with 500ms debounce and save status"
  - "useLocalBackup hook with throttled localStorage writes and recovery"
  - "Markdown preview in bullet fields (experience, education, projects)"
  - "Summary section preview toggle"
  - "Save status indicator in builder header"
  - "Recovery banner for localStorage drafts"
affects: [05-pdf-export, 06-ai-optimization, 07-templates]

# Tech tracking
tech-stack:
  added: [react-markdown@10.1.0, "@tailwindcss/typography@0.5.19"]
  patterns: [debounced-autosave, localStorage-backup-recovery, inline-markdown-preview]

key-files:
  created:
    - frontend/src/hooks/use-autosave.ts
    - frontend/src/hooks/use-local-backup.ts
  modified:
    - frontend/src/app/builder/[cvId]/page.tsx
    - frontend/src/components/builder/sections/experience-section.tsx
    - frontend/src/components/builder/sections/education-section.tsx
    - frontend/src/components/builder/sections/projects-section.tsx
    - frontend/src/components/builder/sections/summary-section.tsx
    - frontend/src/app/globals.css
    - frontend/package.json

key-decisions:
  - "Autosave uses ref-based debounce timer (not lodash) -- zero new runtime deps for hooks"
  - "localStorage backup throttled to 1s writes to avoid perf issues on rapid typing"
  - "Markdown preview only shows when markdown syntax detected via regex /[*_`\\[]/  -- reduces visual noise"
  - "Summary preview is opt-in toggle (default off), bullets are always-on when markdown detected"
  - "clearBackup called on every successful autosave to keep localStorage in sync"

patterns-established:
  - "Hooks directory: frontend/src/hooks/ for custom React hooks"
  - "Autosave pattern: debounce timer in ref, status state machine (idle->saving->saved->idle), unmount flush"
  - "localStorage backup: throttled writes, recovery detection on mount, clearBackup after server sync"
  - "Markdown preview: regex-gated inline preview below inputs, prose class for styling"

# Metrics
duration: 4min
completed: 2026-01-31
---

# Phase 3 Plan 3: Autosave, localStorage Backup, and Markdown Preview Summary

**Debounced 500ms autosave with save status UI, localStorage backup with recovery banner, and react-markdown bullet previews in experience/education/projects/summary sections**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-31T11:03:03Z
- **Completed:** 2026-01-31T11:07:11Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- useAutosave hook: 500ms debounce, status indicator (Saving.../All changes saved/Save failed), unmount flush
- useLocalBackup hook: 1s-throttled localStorage writes, recovery detection, clearBackup on server sync
- Builder page integrates both hooks with save status in header and recovery banner
- Markdown preview below bullet inputs in experience, education, and projects sections
- Summary section has toggle-able "Show preview" / "Hide preview" for markdown rendering
- @tailwindcss/typography prose classes for markdown output styling

## Task Commits

Each task was committed atomically:

1. **Task 1: Autosave hook and localStorage backup hook** - `81dad5f` (feat)
2. **Task 2: Markdown rendering in bullet point fields** - `581bab1` (feat)

## Files Created/Modified
- `frontend/src/hooks/use-autosave.ts` - Debounced autosave hook calling updateCV with status tracking
- `frontend/src/hooks/use-local-backup.ts` - localStorage backup and recovery hook with throttled writes
- `frontend/src/app/builder/[cvId]/page.tsx` - Integrated autosave, backup, save status indicator, recovery banner
- `frontend/src/components/builder/sections/experience-section.tsx` - Added markdown preview below bullet inputs
- `frontend/src/components/builder/sections/education-section.tsx` - Added markdown preview below bullet inputs
- `frontend/src/components/builder/sections/projects-section.tsx` - Added markdown preview below bullet inputs
- `frontend/src/components/builder/sections/summary-section.tsx` - Added preview toggle for markdown rendering
- `frontend/src/app/globals.css` - Added @tailwindcss/typography import
- `frontend/package.json` - Added react-markdown and @tailwindcss/typography dependencies

## Decisions Made
- Autosave uses ref-based debounce timer (not lodash) -- zero new runtime deps for the hook itself
- localStorage backup throttled to 1s writes to avoid performance issues on rapid typing
- Markdown preview only shows when markdown syntax detected via regex `/[*_`\[]/` -- reduces visual noise for plain text bullets
- Summary preview is opt-in toggle (default off), bullet previews are always-on when markdown detected
- clearBackup called on every successful autosave to keep localStorage in sync with server
- Added sectionOrder state to builder page to pass to autosave (was missing from 03-02)

## Deviations from Plan

None -- plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None -- no external service configuration required.

## Next Phase Readiness
- Phase 3 (Core CV Builder) complete: all three plans (03-01, 03-02, 03-03) executed
- CV CRUD API, builder wizard UI, autosave, localStorage backup, and markdown preview all working
- Ready for Phase 4 (PDF Export) or Phase 5 (AI Optimization) -- builder can create and persist CVs end-to-end

---
*Phase: 03-core-cv-builder*
*Completed: 2026-01-31*
