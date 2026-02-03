# Phase 13-01 Summary: Backend Tier Enforcement

## Completed

### Task 1: Tier Checking Dependencies
- Added `is_pro_user()` function to deps.py - checks subscription_tier, subscription_status, and tier_valid_until for grace period
- Added `require_pro()` dependency - returns 403 with structured error response including upgrade_url
- Added `FREE_TEMPLATES` frozenset with 4 templates (one per category)
- Added `is_template_free()` and `is_template_pro()` helper functions

### Task 2: CV and Template Enforcement
- Added `FREE_CV_LIMIT = 1` constant
- Modified `create_cv` to check CV count for free users
- Modified `duplicate_cv` to check CV count for free users
- Modified `update_cv` to check template tier when template_id changes
- All 403 responses include error code, message, upgrade_url

### Task 3: Export and AI Gating
- Changed DOCX export to use `require_pro` dependency
- PDF export remains using `get_current_user` (available to all)
- All 5 AI endpoints now use `require_pro`:
  - improve_bullet_endpoint
  - analyze_jd_endpoint
  - suggest_gap_framing_endpoint
  - parse_cv_text_endpoint
  - parse_cv_file_endpoint

## Files Modified
- `backend/app/api/deps.py` - Added tier checking utilities
- `backend/app/services/templates.py` - Added template tier configuration
- `backend/app/api/cvs.py` - Added CV limit and template checks
- `backend/app/api/export.py` - Gated DOCX export
- `backend/app/api/ai.py` - Gated all AI endpoints

## Verification
- ✓ require_pro dependency exists and raises 403
- ✓ is_pro_user correctly evaluates tier, status, and grace period
- ✓ FREE_TEMPLATES contains 4 templates
- ✓ create_cv and duplicate_cv check CV count
- ✓ update_cv checks template tier
- ✓ DOCX export uses require_pro
- ✓ All 5 AI endpoints use require_pro
- ✓ PDF export still uses get_current_user

## Commit
`feat(13): add backend tier enforcement for Pro features`
