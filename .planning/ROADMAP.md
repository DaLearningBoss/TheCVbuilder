# Roadmap: TheCVbuilder

## Overview

TheCVbuilder delivers a complete CV creation experience across 11 phases: from project scaffolding and authentication through a guided step-by-step builder, template system, PDF/DOCX export, transparent AI assistance, ATS optimization, and finally multi-CV management with personalized onboarding. The critical path runs Foundation through Export (Phases 1-6), delivering a fully functional CV builder before layering on the AI differentiators (Phases 7-9) and polish features (Phases 10-11).

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Project scaffolding, database schema, app shells for Next.js and FastAPI
- [x] **Phase 2: Authentication** - Email signup/login with persistent sessions
- [x] **Phase 3: Core CV Builder** - Step-by-step guided flow with autosave and markdown editing
- [x] **Phase 4: Builder Interactions** - Drag-and-drop section reordering and undo/redo
- [ ] **Phase 5: Templates & Preview** - ATS-safe template catalog with live split-screen preview
- [ ] **Phase 6: Export Pipeline** - PDF and DOCX export with on-demand PDF preview
- [ ] **Phase 7: AI Bullet Improvement** - Transparent AI rewriting with options, rationale, and tone control
- [ ] **Phase 8: AI Analysis & Tailoring** - Job description tailoring, quality checks, and gap detection
- [ ] **Phase 9: ATS Optimization** - AI-powered ATS scoring with keyword analysis and regional rules
- [ ] **Phase 10: Multi-CV Management** - Dashboard with multiple CVs, duplication, and role labeling
- [ ] **Phase 11: Onboarding** - Career stage, industry, and region selection with personalized defaults

## Phase Details

### Phase 1: Foundation
**Goal**: Both services running locally with a connected database and deployable to Railway, providing the skeleton that all features build on
**Depends on**: Nothing (first phase)
**Requirements**: None (infrastructure phase -- enables all 36 requirements)
**Success Criteria** (what must be TRUE):
  1. Next.js app loads in browser at localhost with TailwindCSS styling working
  2. FastAPI returns a health check response at its API endpoint
  3. PostgreSQL database is running with initial schema (users table, CVs table with JSONB content column) applied via Alembic migration
  4. Frontend can make an API call to the backend and receive a response (CORS configured)
  5. Both services deploy to Railway and the deployed app loads in a browser
**Plans**: 4 plans

Plans:
- [x] 01-01-PLAN.md — Scaffold Next.js frontend with TailwindCSS and shadcn/ui
- [x] 01-02-PLAN.md — Scaffold FastAPI backend with PostgreSQL, Alembic, and health check
- [x] 01-03-PLAN.md — Wire frontend-backend integration with CORS
- [x] 01-04-PLAN.md — Railway deployment and production verification (Railway deploy deferred)

### Phase 2: Authentication
**Goal**: Users can create accounts and securely access their data across sessions
**Depends on**: Phase 1
**Requirements**: AUTH-01, AUTH-02, AUTH-03
**Success Criteria** (what must be TRUE):
  1. User can create an account with email and password and land on an authenticated page
  2. User can close the browser, reopen it, and still be logged in (session persists across refresh)
  3. User can log out from any page in the application and is redirected to the login screen
  4. User who is not logged in cannot access protected pages (redirected to login)
**Plans**: 2 plans

Plans:
- [x] 02-01-PLAN.md — Backend auth: security utils (pwdlib/Argon2, PyJWT) and auth API endpoints (register, login, logout, me)
- [x] 02-02-PLAN.md — Frontend auth: auth context, login/register pages, dashboard, route protection

### Phase 3: Core CV Builder
**Goal**: Users can create a CV through a guided step-by-step flow, edit content with markdown, and never lose their work
**Depends on**: Phase 2
**Requirements**: BUILD-01, BUILD-03, BUILD-04, BUILD-05, BUILD-07
**Success Criteria** (what must be TRUE):
  1. User can walk through each CV section step-by-step (personal details, summary, experience, education, skills, certifications, projects) and enter content
  2. User can type markdown in bullet point fields and see it rendered as formatted text in the section preview
  3. User sees a progress indicator that updates as they complete sections
  4. User can stop typing and their changes are saved automatically within 500ms -- refreshing the page shows the same content
  5. User can close the browser without saving, reopen, and recover their draft from localStorage backup
**Plans**: 3 plans

Plans:
- [x] 03-01-PLAN.md — Backend CV CRUD API + frontend API client
- [x] 03-02-PLAN.md — Builder wizard UI with stepper, progress indicator, and all 7 section forms
- [x] 03-03-PLAN.md — Autosave, localStorage backup, and markdown rendering

### Phase 4: Builder Interactions
**Goal**: Users have full control over CV structure with drag-and-drop and can safely experiment with undo/redo
**Depends on**: Phase 3
**Requirements**: BUILD-02, BUILD-06
**Success Criteria** (what must be TRUE):
  1. User can drag CV sections to reorder them, and the new order persists after page refresh
  2. User can hide a section and it disappears from the CV; unhiding restores it with content intact
  3. User can rename a section (e.g., "Work Experience" to "Professional Experience")
  4. User can undo the last change with Ctrl+Z/Cmd+Z and redo with Ctrl+Shift+Z/Cmd+Shift+Z
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md — Section management: drag-and-drop reorder, hide/show, rename with @dnd-kit
- [x] 04-02-PLAN.md — Undo/redo system with history stack and keyboard shortcuts

### Phase 5: Templates & Preview
**Goal**: Users can choose from professional ATS-safe templates and see their CV update live as they edit
**Depends on**: Phase 3
**Requirements**: TMPL-01, TMPL-02, TMPL-03, PREV-01, PREV-03
**Success Criteria** (what must be TRUE):
  1. User can browse and select from 8+ templates organized by category (corporate, technical, creative, executive)
  2. User can customize the selected template's font (from ATS-safe options), spacing/margins, and accent color
  3. All templates render as single-column layouts with no tables or graphics (ATS compliance enforced)
  4. User sees a live HTML preview of their CV in a split-screen layout that updates as they type
  5. User can switch templates in preview mode and immediately see their CV content in the new template
**Plans**: 3 plans

Plans:
- [ ] 05-01-PLAN.md — Template type system, 8 ATS-safe template definitions, registry, and CVRenderer component
- [ ] 05-02-PLAN.md — Template catalog browser UI, customization panel, and API persistence for template choices
- [ ] 05-03-PLAN.md — Live split-screen preview integration with builder page and template drawer

### Phase 6: Export Pipeline
**Goal**: Users can export their CV as a professional PDF or editable DOCX, and preview the exact PDF output on demand
**Depends on**: Phase 5
**Requirements**: EXPT-01, EXPT-02, EXPT-03, PREV-02
**Success Criteria** (what must be TRUE):
  1. User can click "Preview as PDF" and see the exact server-rendered PDF output in the browser
  2. User can export their CV as a PDF with embedded fonts that renders correctly on any device (A4 or US Letter based on region)
  3. User can export their CV as a DOCX file that opens cleanly in Microsoft Word and Google Docs without corruption warnings
  4. Exported files use smart naming based on user's name and target role (e.g., "John-Smith-Resume.pdf")
**Plans**: TBD

Plans:
- [ ] 06-01: TBD
- [ ] 06-02: TBD

### Phase 7: AI Bullet Improvement
**Goal**: Users can improve their CV bullet points with transparent AI assistance that shows options and explains changes
**Depends on**: Phase 3
**Requirements**: AI-01, AI-02, AI-05
**Success Criteria** (what must be TRUE):
  1. User can click "Improve" on any bullet point and receive 2-3 AI-generated rewrite options alongside their original text
  2. User can see a rationale for each AI suggestion (e.g., "Added quantified impact", "Replaced passive voice") explaining what changed and why
  3. User can accept one suggestion or keep their original -- AI never auto-applies changes
  4. User can select an AI tone (conservative, modern, executive) before generating suggestions, and the output style changes accordingly
**Plans**: TBD

Plans:
- [ ] 07-01: TBD
- [ ] 07-02: TBD

### Phase 8: AI Analysis & Tailoring
**Goal**: Users can tailor their CV to specific job descriptions and get actionable feedback on content quality
**Depends on**: Phase 7
**Requirements**: AI-03, AI-04, AI-06
**Success Criteria** (what must be TRUE):
  1. User can paste a job description and receive keyword suggestions with gap analysis showing which skills/terms are missing from their CV
  2. User sees inline warnings for weak language, cliches, and date inconsistencies as they edit
  3. User with employment gaps sees detected gaps highlighted with suggested framing options (freelance, education, projects)
**Plans**: TBD

Plans:
- [ ] 08-01: TBD
- [ ] 08-02: TBD

### Phase 9: ATS Optimization
**Goal**: Users can score their CV against ATS best practices and understand exactly what to improve
**Depends on**: Phase 7
**Requirements**: ATS-01, ATS-02, ATS-03
**Success Criteria** (what must be TRUE):
  1. User can request an ATS score (0-100) with a breakdown showing formatting, keywords, section naming, and consistency subscores
  2. When a job description is provided, user sees a keyword match analysis showing matched and missing keywords from the JD
  3. ATS checks apply regional rules based on user's selected region (US: flags photo/age if present, EU: flags missing photo, UK: hybrid rules)
**Plans**: TBD

Plans:
- [ ] 09-01: TBD

### Phase 10: Multi-CV Management
**Goal**: Users can manage multiple CVs targeted at different roles from a central dashboard
**Depends on**: Phase 2, Phase 3
**Requirements**: MGMT-01, MGMT-02, MGMT-03, MGMT-04
**Success Criteria** (what must be TRUE):
  1. User can create multiple CVs from their dashboard, each as an independent document
  2. User can duplicate an existing CV to use as a starting point for a new version
  3. User can label each CV with a target role (e.g., "Google PM", "McKinsey Consultant")
  4. Dashboard displays CV cards showing title, last edited date, and target role for each CV
**Plans**: TBD

Plans:
- [ ] 10-01: TBD

### Phase 11: Onboarding
**Goal**: New users get a personalized experience from their first interaction, with smart defaults based on their career context
**Depends on**: Phase 5
**Requirements**: ONBD-01, ONBD-02, ONBD-03, ONBD-04
**Success Criteria** (what must be TRUE):
  1. New user is guided through an onboarding flow asking career stage (student, early, mid, senior, executive)
  2. New user selects their target industry and target region (US, EU, UK, Other) during onboarding
  3. After onboarding, the system pre-selects an appropriate template and section order based on the user's answers (e.g., student gets education-first layout, executive gets executive template)
  4. User can skip onboarding and still use the product with sensible generic defaults
**Plans**: TBD

Plans:
- [ ] 11-01: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 -> 9 -> 10 -> 11

Note: Phases 4, 7, and 10 can technically start after Phase 3 completes (parallel-capable), but sequential execution is the default for solo development.

| Phase | Plans Complete | Status | Completed |
|-------|---------------|--------|-----------|
| 1. Foundation | 4/4 | Complete (Railway deploy deferred) | 2026-01-30 |
| 2. Authentication | 2/2 | Complete | 2026-01-31 |
| 3. Core CV Builder | 3/3 | Complete | 2026-01-31 |
| 4. Builder Interactions | 2/2 | Complete | 2026-01-31 |
| 5. Templates & Preview | 0/3 | Not started | - |
| 6. Export Pipeline | 0/TBD | Not started | - |
| 7. AI Bullet Improvement | 0/TBD | Not started | - |
| 8. AI Analysis & Tailoring | 0/TBD | Not started | - |
| 9. ATS Optimization | 0/TBD | Not started | - |
| 10. Multi-CV Management | 0/TBD | Not started | - |
| 11. Onboarding | 0/TBD | Not started | - |
