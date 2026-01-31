# Requirements: TheCVbuilder

**Defined:** 2026-01-29
**Core Value:** A user can create a professional, ATS-optimized CV and export it as a clean PDF -- in one session, without friction.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication

- [x] **AUTH-01**: User can create account with email and password
- [x] **AUTH-02**: User session persists across browser refresh
- [x] **AUTH-03**: User can log out from any page

### Onboarding

- [ ] **ONBD-01**: User selects career stage during onboarding (student, early, mid, senior, executive)
- [ ] **ONBD-02**: User selects target industry during onboarding
- [ ] **ONBD-03**: User selects target region during onboarding (US, EU, UK, Other)
- [ ] **ONBD-04**: System personalizes template defaults and section order based on onboarding answers

### CV Builder

- [x] **BUILD-01**: User can create CV through step-by-step guided flow (personal details, summary, experience, education, skills, certifications, projects)
- [x] **BUILD-02**: User can reorder, hide, or rename CV sections via drag-and-drop
- [x] **BUILD-03**: User can edit bullet points using markdown input with rendered preview
- [x] **BUILD-04**: User sees progress indicator showing CV completion
- [x] **BUILD-05**: System autosaves CV changes (debounced, <500ms latency)
- [x] **BUILD-06**: User can undo and redo changes (Ctrl+Z/Cmd+Z support)
- [x] **BUILD-07**: System stores draft in localStorage as backup/fallback

### AI Assistance

- [ ] **AI-01**: User can improve bullet points with AI (2-3 rewrite options, accept/reject)
- [ ] **AI-02**: AI shows rationale for each suggestion ("Added quantified impact", "Replaced passive voice")
- [ ] **AI-03**: User can paste job description to get keyword suggestions and gap analysis
- [ ] **AI-04**: AI detects weak language, cliches, employment gaps, and date inconsistencies
- [ ] **AI-05**: User can select AI tone (conservative, modern, executive) before generating suggestions
- [ ] **AI-06**: AI detects employment gaps and suggests framing (freelance, education, projects)

### ATS Optimization

- [ ] **ATS-01**: System provides AI-powered ATS score (0-100) with breakdown (formatting, keywords, sections, consistency)
- [ ] **ATS-02**: When job description provided, system shows keyword match analysis and missing keywords
- [ ] **ATS-03**: System applies regional ATS rules based on user's selected region (US: no photo/age, EU: photo expected, UK: hybrid)

### Templates

- [ ] **TMPL-01**: System provides 8+ ATS-safe templates across categories (corporate, technical, creative, executive)
- [ ] **TMPL-02**: User can customize template fonts (ATS-safe fonts only), spacing/margins, and accent color
- [ ] **TMPL-03**: All templates enforce single-column layout with no tables or graphics (ATS compliance)

### Preview

- [ ] **PREV-01**: User sees live HTML preview of CV that updates as they edit (split-screen on desktop)
- [ ] **PREV-02**: User can click "Preview as PDF" to see exact PDF rendering on demand
- [ ] **PREV-03**: User can switch templates in preview mode

### Export

- [ ] **EXPT-01**: User can export CV as PDF (server-side via ReportLab, embedded fonts, A4 + US Letter)
- [ ] **EXPT-02**: User can export CV as DOCX (python-docx, editable in Word/Google Docs, ATS-compatible)
- [ ] **EXPT-03**: Exported files use smart naming (e.g., "John-Smith-Resume.pdf")

### Multi-CV Management

- [ ] **MGMT-01**: User can create multiple CVs
- [ ] **MGMT-02**: User can duplicate an existing CV as starting point
- [ ] **MGMT-03**: User can label CVs by target role (e.g., "Google PM", "McKinsey Consultant")
- [ ] **MGMT-04**: Dashboard shows CV cards with title, last edited, and target role

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Authentication

- **AUTH-04**: User can sign up/login with Google OAuth
- **AUTH-05**: User can sign up/login with LinkedIn OAuth
- **AUTH-06**: User can sign up via magic link (passwordless)
- **AUTH-07**: User can reset password via email link

### Payments

- **PAY-01**: Free tier limits (1 CV, 3 templates, PDF only, limited AI)
- **PAY-02**: Pro tier ($12/month or $99/year) with unlimited features
- **PAY-03**: Stripe Checkout integration for subscription management

### Version History

- **VERS-01**: User can view version history of a CV with timestamps
- **VERS-02**: User can restore a previous version of a CV
- **VERS-03**: User can compare versions side-by-side

### Sharing

- **SHARE-01**: User can generate shareable link for recruiter
- **SHARE-02**: User can view analytics (who viewed, when)

### Advanced Features

- **ADV-01**: LinkedIn profile import
- **ADV-02**: Cover letter builder
- **ADV-03**: Multi-language CV generation
- **ADV-04**: Expert CV review (human, upsell)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Payment tiers / Stripe | Validate product-market fit before monetizing |
| Version history | Adds complexity without core value for V1 |
| LinkedIn import/export | API complexity, changes frequently |
| Cover letter builder | Separate product, doubles scope |
| Portfolio/creative layouts | ATS-hostile, conflicts with core philosophy |
| Team/recruiter features | Different product category |
| Mobile app | Responsive web is sufficient |
| Job board integrations | Not core to CV building |
| Interview prep | Different product category |
| Video CV / interactive elements | No ATS supports this |
| Two-column templates | ATS parsing failures documented |
| Skill bars / infographics | ATS cannot interpret visual skill representations |
| Template builder (user-created) | Massive engineering effort, low ROI |
| Real-time collaboration | Not needed for individual CV building |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 2: Authentication | Complete |
| AUTH-02 | Phase 2: Authentication | Complete |
| AUTH-03 | Phase 2: Authentication | Complete |
| ONBD-01 | Phase 11: Onboarding | Pending |
| ONBD-02 | Phase 11: Onboarding | Pending |
| ONBD-03 | Phase 11: Onboarding | Pending |
| ONBD-04 | Phase 11: Onboarding | Pending |
| BUILD-01 | Phase 3: Core CV Builder | Complete |
| BUILD-02 | Phase 4: Builder Interactions | Complete |
| BUILD-03 | Phase 3: Core CV Builder | Complete |
| BUILD-04 | Phase 3: Core CV Builder | Complete |
| BUILD-05 | Phase 3: Core CV Builder | Complete |
| BUILD-06 | Phase 4: Builder Interactions | Complete |
| BUILD-07 | Phase 3: Core CV Builder | Complete |
| AI-01 | Phase 7: AI Bullet Improvement | Pending |
| AI-02 | Phase 7: AI Bullet Improvement | Pending |
| AI-03 | Phase 8: AI Analysis & Tailoring | Pending |
| AI-04 | Phase 8: AI Analysis & Tailoring | Pending |
| AI-05 | Phase 7: AI Bullet Improvement | Pending |
| AI-06 | Phase 8: AI Analysis & Tailoring | Pending |
| ATS-01 | Phase 9: ATS Optimization | Pending |
| ATS-02 | Phase 9: ATS Optimization | Pending |
| ATS-03 | Phase 9: ATS Optimization | Pending |
| TMPL-01 | Phase 5: Templates & Preview | Pending |
| TMPL-02 | Phase 5: Templates & Preview | Pending |
| TMPL-03 | Phase 5: Templates & Preview | Pending |
| PREV-01 | Phase 5: Templates & Preview | Pending |
| PREV-02 | Phase 6: Export Pipeline | Pending |
| PREV-03 | Phase 5: Templates & Preview | Pending |
| EXPT-01 | Phase 6: Export Pipeline | Pending |
| EXPT-02 | Phase 6: Export Pipeline | Pending |
| EXPT-03 | Phase 6: Export Pipeline | Pending |
| MGMT-01 | Phase 10: Multi-CV Management | Pending |
| MGMT-02 | Phase 10: Multi-CV Management | Pending |
| MGMT-03 | Phase 10: Multi-CV Management | Pending |
| MGMT-04 | Phase 10: Multi-CV Management | Pending |

**Coverage:**
- v1 requirements: 36 total
- Mapped to phases: 36
- Unmapped: 0

---
*Requirements defined: 2026-01-29*
*Last updated: 2026-01-29 after roadmap creation*
