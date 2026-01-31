---
phase: 04-builder-interactions
plan: 02
subsystem: ui
tags: [undo-redo, keyboard-shortcuts, history-stack, react-hooks, structuredClone]

# Dependency graph
requires:
  - phase: 03-core-cv-builder
    provides: Builder page with stepper, autosave hook, section forms, cv-types
  - phase: 04-builder-interactions
    plan: 01
    provides: Section management with drag-and-drop, hide/show, rename, sectionMeta state
provides:
  - useUndoRedo hook with dual-stack history, keyboard shortcuts, and callbacks
  - Undo/redo UI buttons in builder header with disabled states
  - History tracking for content edits, section reorder, visibility toggle, and rename
affects: [05-templates-preview, 06-export]

# Tech tracking
tech-stack:
  added: []
  patterns: [ref-based-history-stack, structuredClone-deep-copy, debounced-snapshots, undo-redo-guard-flag]

key-files:
  created:
    - frontend/src/hooks/use-undo-redo.ts
  modified:
    - frontend/src/app/builder/[cvId]/page.tsx

key-decisions:
  - "Ref-based stacks (pastRef/futureRef/currentRef) avoid re-renders; only canUndo/canRedo are state"
  - "structuredClone for deep-copying state snapshots to prevent reference mutation"
  - "1-second debounce threshold for content edit snapshots to coalesce rapid typing into single undo steps"
  - "isUndoRedoRef flag with setTimeout reset prevents restored state from being pushed back onto history"
  - "Initial baseline pushed after CV data loads -- users can always undo to the server-loaded state"

patterns-established:
  - "Undo/redo guard pattern: isUndoRedoRef flag set during state restoration, cleared on next tick"
  - "Debounced snapshot pattern: lastSnapshotRef tracks time, only pushes if >threshold since last push"
  - "Callback-driven undo/redo: hook calls onUndo/onRedo, page component applies state (separation of concerns)"

# Metrics
duration: 3min
completed: 2026-01-31
---

# Phase 4 Plan 2: Undo/Redo Summary

**Dual-stack undo/redo with Ctrl/Cmd+Z keyboard shortcuts, UI buttons, and 50-entry history covering content edits, reorder, visibility, and rename**

## Performance

- **Duration:** 3 min
- **Started:** 2026-01-31T12:56:11Z
- **Completed:** 2026-01-31T12:59:27Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Built useUndoRedo hook with dual-stack history (past/future), configurable maxHistory (default 50), and keyboard shortcut listener
- Wired undo/redo into builder page with Undo2/Redo2 icon buttons in header
- Added snapshot points at content edits (debounced 1s), section reorder, visibility toggle, and rename
- Undo/redo changes flow through existing autosave for automatic server persistence

## Task Commits

Each task was committed atomically:

1. **Task 1: Build useUndoRedo hook with history stack and keyboard shortcuts** - `92d36ed` (feat)
2. **Task 2: Wire undo/redo into builder page with UI controls** - `4b5d7b8` (feat)

## Files Created/Modified
- `frontend/src/hooks/use-undo-redo.ts` - Generic history stack hook with undo/redo operations, canUndo/canRedo booleans, onUndo/onRedo callbacks, and keyboard shortcut listener
- `frontend/src/app/builder/[cvId]/page.tsx` - Integrated useUndoRedo hook, added Undo2/Redo2 buttons in header, snapshot logic before state-changing operations, isUndoRedoRef guard flag

## Decisions Made
- Used structuredClone (native browser API) for deep-copying state snapshots -- zero dependencies, handles nested objects/arrays correctly
- Ref-based stacks (useRef) for history to avoid unnecessary re-renders; only canUndo/canRedo are useState (they drive button disabled states)
- 1-second debounce threshold for content edit snapshots -- rapid typing coalesces into a single undo step instead of per-keystroke entries
- isUndoRedoRef flag with setTimeout(0) reset prevents the restored state from being pushed back onto the undo stack when React processes the state updates
- Initial baseline pushed after CV data loads from server, so users can always undo back to the last-saved state
- Undo/redo changes naturally trigger autosave (no special handling) since autosave watches content/sectionOrder/sectionMeta

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required. Zero new dependencies added.

## Next Phase Readiness
- Phase 4 (Builder Interactions) complete -- both section management and undo/redo are in place
- Ready for Phase 5 (Templates & Preview) -- all builder state management is established
- All state changes (content, sectionOrder, sectionMeta) are undoable and auto-saved

---
*Phase: 04-builder-interactions*
*Completed: 2026-01-31*
