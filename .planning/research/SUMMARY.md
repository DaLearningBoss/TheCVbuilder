# Project Research Summary

**Project:** TheCVbuilder
**Domain:** Professional CV/Resume Builder Web Application
**Researched:** 2026-01-29
**Confidence:** HIGH

## Executive Summary

TheCVbuilder is a professional CV builder targeting job seekers frustrated by opaque AI tools and ATS anxiety (77% of job seekers). The product's core differentiator is transparent, human-controlled AI assistance — never auto-applying suggestions, always showing 2-3 options with rationale. Research reveals this is a genuine market gap: only Upplai offers AI transparency, and no major competitor handles regional CV standards (US/EU/UK differences).

The recommended technical approach is straightforward: Next.js 16 frontend with FastAPI backend, PostgreSQL with JSONB for flexible CV data, ReportLab for programmatic PDF generation, and GPT-4.1-mini for AI features. This stack is proven across multiple production resume builders (Reactive Resume handles 1.3M+ resumes with similar architecture). The two-service pattern (frontend + backend) maps naturally to the domain: frontend handles the step-by-step builder UI and live preview, backend handles AI proxy, document generation, ATS scoring, and data persistence.

The highest-risk areas are ATS compliance (98% of Fortune 500 use ATS systems that silently reject poorly-formatted CVs), PDF font embedding (CVs render broken on recruiter systems without embedded fonts), and GDPR compliance for AI features (sending EU user data to OpenAI's US-based inference requires DPA, data minimization, and DPIA). These must be solved in Phase 1 foundation work — they cannot be retrofitted. Secondary risks include AI content getting flagged as AI-generated (requires careful prompt engineering) and data model rigidity (career changers, freelancers, and international users have non-standard work histories that basic schemas cannot represent).

## Key Findings

### Recommended Stack

The proposed stack (Next.js + FastAPI + PostgreSQL + TailwindCSS + ReportLab + python-docx + OpenAI + Railway) is sound and production-ready. Research uncovered optimizations and one critical change: upgrade GPT-4o-mini to GPT-4.1-mini for CV-related tasks. Despite 2.7x higher per-token cost, GPT-4.1-mini offers superior instruction-following (critical for structured CV rewrites), more recent knowledge (Jun 2024 vs Oct 2023), and 1M context window. At typical CV workloads, the absolute cost difference is $5-15/month — negligible compared to quality improvement.

**Core technologies:**
- **Next.js 16 + React 19.2**: Modern frontend with Turbopack bundler, React Compiler auto-memoization, Server Components. The standard for production React apps in 2026.
- **FastAPI 0.128 + Python 3.12**: Async-first API backend with auto-generated OpenAPI docs, Pydantic v2 integration, dependency injection for auth. Ideal for AI proxy, PDF/DOCX generation, and ATS scoring endpoints.
- **PostgreSQL 16+ with JSONB**: Hybrid relational + JSONB schema. Fixed fields (user_id, template_id, timestamps) as columns for queryability; CV content as JSONB for flexibility. Proven pattern: Reactive Resume stores 1.3M+ resumes this way.
- **ReportLab 4.4.9**: Programmatic PDF generation via Platypus engine. Full control over typography and layout — essential for pixel-perfect CV templates and ATS compliance. Faster than HTML-to-PDF alternatives.
- **python-docx + docxtpl**: DOCX generation via Jinja2-templated Word documents. Competitive edge: Enhancv and Novoresume offer PDF-only and are criticized for it.
- **Zustand + Zundo + Immer**: Lightweight state management with built-in undo/redo. Essential for multi-step builder where users try AI suggestions and may want to revert. 14M+ weekly downloads.
- **TailwindCSS 4 + shadcn/ui**: Utility-first CSS with 40-60% faster builds (v4 rewrite). shadcn/ui components are copy-pasted (you own them), not dependencies. Most popular React component approach in 2025-2026.
- **Railway EU-West**: All-in-one hosting for Next.js, FastAPI, and PostgreSQL. EU data residency (GDPR compliance), auto-HTTPS, private networking between services. Usage-based pricing fits early-stage budget.

**Critical stack note:** Avoid NextAuth/Auth.js/Better Auth. Main maintainer quit Jan 2025, v5 never left beta. For email-only auth in V1, FastAPI-issued JWTs are simpler, more reliable, and avoid ecosystem churn. Use PyJWT (officially recommended by FastAPI) + pwdlib with Argon2 (OWASP-recommended password hashing).

### Expected Features

Research analyzed 12 competitors (Zety, Resume.io, Novoresume, Enhancv, Kickresume, FlowCV, Teal, Rezi, Reactive Resume, Upplai, Huntr, Jobscan) across 15+ review sources and market reports.

**Must have (table stakes):**
- **Step-by-step guided builder** with standard CV sections (personal, summary, experience, education, skills, certifications) — every major competitor has this, users expect structured flow
- **Real-time preview** (split-screen is gold standard per Kickresume) — users expect to see changes as they type
- **5+ ATS-safe templates** (single-column, no graphics/icons, standard fonts) — fewer than 5 feels like a toy product
- **Template customization** (fonts, colors, spacing, margins) — expected by users, available in Teal, Enhancv, FlowCV
- **PDF export** (server-side, embedded fonts, A4 + Letter) — universal expectation, must be text-based for ATS
- **DOCX export** — many employers request Word format; Enhancv/Novoresume are criticized for lacking this
- **Section reordering** (drag-and-drop) — users expect control over section order (education before experience for students, vice versa for mid-career)
- **User accounts with cloud save** — every competitor requires this, users expect to return and edit
- **Multi-CV management** (create, duplicate, label by target role) — table stakes for active job seekers applying to multiple positions
- **Autosave** — Enhancv's autosave is praised, Novoresume is CRITICIZED for lacking it. Absence is a dealbreaker.
- **ATS compatibility check** — Zety, Rezi, Enhancv, Teal, Kickresume all have this. Users expect to know their ATS score.
- **Progress indicator** — users expect to know how far along they are in the builder flow (reduces abandonment)

**Should have (competitive differentiators):**
- **AI bullet improvement with accept/reject (2-3 options)** — PRIMARY differentiator. Only Upplai and Huntr do this transparently. Most competitors auto-apply or provide generic output. 78% of hiring managers look for personalized details.
- **AI transparency (show what changed and why)** — Only Upplai explains rationale. Market gap. Show why: "Added quantified impact" or "Replaced passive voice."
- **Regional ATS rules (US/EU/UK)** — Almost NO competitor handles regional differences. TopCV.io documents the differences but builders don't adapt. US: no photo. EU: photo expected. UK: personal statement, British spelling.
- **AI quality checks** (weak language, cliches, gaps, date inconsistency) — real-time feedback as user types, not just a score
- **AI tone control** (conservative/modern/executive) — no major competitor offers explicit tone selection. Unique feature.
- **Onboarding flow** (career stage, industry, region) — no builder does career-stage-aware onboarding well. Pre-select template, section order, content guidance based on answers.
- **Gap-aware resume building** — only RezumAI and Resumly explicitly handle employment gaps. 42% of hiring managers flag unexplained gaps. Detect gaps, suggest framing (freelance, education, projects).
- **Undo/redo support** — surprisingly few builders offer this. Standard in document editors. Essential for AI-assisted workflow.
- **Custom sections** — Enhancv, Teal, Reactive Resume support this. Critical for niche roles (Publications, Volunteering, Projects, Awards).

**Defer (v2+):**
- **Cover letter builder** — every competitor bundles it, but it's a separate product with different UX. Building both at once doubles scope. Nail resume first.
- **LinkedIn import** — API complexity, changes frequently. Novoresume lacks this and users complain, but implementation is fragile.
- **Job tracker** — Resume.io's career dashboard, Teal's job tracker are separate products bolted on. Scope creep.
- **OAuth (Google, LinkedIn)** — email is sufficient for V1
- **Multi-language CV generation** — massive scope

### Architecture Approach

Two-service architecture on Railway: Next.js frontend (UI, routing, live HTML preview, local storage backup) communicates with FastAPI backend (auth, CV CRUD, AI proxy, PDF/DOCX generation, ATS scoring) over REST, backed by PostgreSQL. This is the standard pattern for this domain and maps naturally to component responsibilities.

**Major components:**

1. **Template System (ReportLab Platypus)** — Python class hierarchy. Each template inherits from BaseTemplate and defines how to render resume data into ReportLab flowables. NOT HTML-to-PDF conversion. Templates are programmatic, using Platypus's SimpleDocTemplate, PageTemplate, Frame, Paragraph, Table, Spacer objects. Full control over typography, spacing, page breaks.

2. **Split-Screen Preview** — HTML approximation (live, instant updates) + exact PDF on demand. HTML/CSS rendering visually approximates PDF output and updates as user types. "Preview as PDF" button triggers server-side ReportLab generation for pixel-perfect accuracy. This is the same pattern used by production builders (NestCV, Reactive Resume). HTML preview will never be pixel-perfect vs PDF — this is acceptable.

3. **Autosave System** — Three-layer protection: (1) Local storage (immediate backup, survives crashes), (2) Debounced API save (500ms idle), (3) Server persistence (PostgreSQL, source of truth). On load, compare localStorage timestamp with server updated_at and use whichever is newer. Implements optimistic concurrency control to handle multi-tab conflicts.

4. **AI Proxy Architecture** — FastAPI as AI proxy with tiered caching. Frontend never touches OpenAI directly. Provides cost control (rate limiting), caching, prompt engineering control, ability to swap models. Cache generic improvements (bullet rewrites without JD context) for 24h. Never cache JD-specific tailoring. Use in-memory TTLCache for V1 (move to Redis only if multi-worker needed).

5. **PostgreSQL Data Model (Hybrid Relational + JSONB)** — Relational columns for fixed, queryable fields (user_id, template_id, title, target_role, section_order, timestamps). JSONB for flexible, nested resume content (sections and entries). This pattern eliminates JOINs (single row, single query), handles autosave efficiently (partial JSONB updates), and supports schema flexibility (custom sections, nested roles). Proven at scale: Reactive Resume stores 1.3M+ resumes this way.

6. **DOCX Pipeline (docxtpl + Jinja2)** — Use python-docx-template (docxtpl) rather than raw python-docx. Design DOCX templates in Microsoft Word with Jinja2 tags, then render with resume data. Produces more polished output than programmatic building. Template files stored in backend/templates/docx/. One .docx file per template_id. Important: PDF and DOCX will not be pixel-identical — this is expected and acceptable.

7. **ATS Scoring (AI-powered)** — GPT-4.1-mini analyzes resume against ATS best practices (and optionally against job description). More flexible than rules engine, adapts to changing ATS practices. Scoring breakdown: formatting (20%), keywords (30%), section naming (10%), bullet quality (15%), consistency (10%), completeness (15%). Regional rules injected into prompt based on user's onboarding region.

8. **EU Data Residency** — Deploy entire stack to Railway EU-West (Netherlands) for V1. All user data stored in EU, GDPR-compliant. US users experience ~100-150ms higher latency but this is acceptable for document builder. Simplifies architecture enormously vs multi-region deployment. Railway supports EU-West on Pro plan, provides DPA, SOC 2 Type II certified.

**Critical architectural constraints:**
- Frontend NEVER talks to PostgreSQL or OpenAI directly. All data and AI access flows through FastAPI. Single security perimeter, cost control, caching layer.
- All templates are single-column, no graphics/icons, no tables for layout, standard section headings (enforced as architectural constraint, not guideline).
- Resume data stored/loaded atomically (no JOINs needed). Autosave updates JSONB paths, not entire documents.
- Direct CORS configuration (not Next.js API proxy). Both services on Railway, no API key hiding needed, proxy adds unnecessary latency.

### Critical Pitfalls

Research identified 20 pitfalls across critical/moderate/minor severity. Top 5 that will cause the most damage if ignored:

1. **ATS Systems Silently Reject Well-Designed CVs** — CVs look beautiful but get 0% parse rate in ATS systems (Taleo, Workday, Lever, Greenhouse, iCIMS). Causes: two-column layouts (content read out of order), tables (skills in tables get missed), headers/footers (25% of ATS cannot parse header content), non-standard section headings, graphics/icons/skill bars. Prevention: Enforce single-column in ALL templates (hard architectural constraint), use only standard section headings (Work Experience, Education, Skills), put contact info in body not headers, test exports against ATS parsers. Phase: Must solve in Phase 1 — every template must be ATS-compliant from day one.

2. **PDF Font Rendering Breaks Across Platforms** — PDFs render beautifully on developer's machine but show black boxes, missing diacritics, or fallback fonts on user's system. Especially affects non-English speakers (large portion of EU users). Cause: ReportLab's 14 standard PDF fonts are not embedded, rely on system fonts. Prevention: Always embed TrueType fonts using pdfmetrics.registerFont() with all four variants (regular, bold, italic, boldItalic). Use font subsetting. Restrict to curated ATS-safe fonts: Inter, Roboto, Source Sans Pro, Liberation Sans. Test on Windows, macOS, Linux with multiple viewers. Phase: Must solve in Phase 1 when PDF generation is first implemented.

3. **Sending EU User CV Data to OpenAI Violates GDPR** — EU users' personal data sent to OpenAI API for AI features. OpenAI processes inference in US even with EU data residency enabled (residency only covers data at rest, not inference processing as of Jan 2026). Potential GDPR violation with fines up to 20M EUR or 4% of global revenue. Prevention: Sign OpenAI DPA (contract with OpenAI Ireland Ltd for EEA customers), implement Standard Contractual Clauses, conduct DPIA before launching AI features, apply data minimization (strip unnecessary PII before sending to OpenAI — send only bullet text and context, NOT name/address/phone), update privacy policy, consider Azure OpenAI (EU-only deployment where all processing stays in EU), implement user consent for AI features. Phase: Phase 1 for legal/consent infrastructure, Phase 2-3 for data minimization in AI pipelines.

4. **CV Data Model Too Rigid for Real-World Career Histories** — Schema cannot accommodate: multiple roles at same company, overlapping freelance engagements, employment gaps, career changes, non-traditional education, international CV conventions. Causes user abandonment (career changers and freelancers are key target audiences). Fixing data model after launch requires migration touching every existing CV. Prevention: Study JSON Resume schema as reference but don't blindly copy. Support flexible date precision (year-only, year-month, full date). Allow multiple roles per company (nested positions). Support concurrent/overlapping dates for freelancers. Make sections fully dynamic (custom section names, reordering, hiding). Include region-specific fields as optional (photo, DOB, nationality). Store bullets as ordered arrays for per-bullet AI operations. Plan for schema migrations from day one (use Alembic). Phase: Phase 1 — data model is hardest thing to change later.

5. **AI-Generated CV Content Gets Flagged as AI-Written** — AI rewrites use recognizable GPT patterns ("spearheaded cross-functional initiatives", "leveraged synergies"). Recruiters and AI detection tools (GPTZero) flag CV as AI-generated. Candidate silently rejected. AI feature meant to help actively harms job prospects. Prevention: Design prompts that produce varied, specific output (preserve user's voice, use concrete numbers, avoid corporate jargon, vary sentence structure). Never auto-apply AI suggestions — always show 2-3 options and let user choose. Add naturalness check to AI pipeline (score for AI-detectability, filter overly generic ones). Include anti-patterns in system prompt: "Do NOT use: spearheaded, leveraged, synergized, orchestrated, pioneered." Encourage users to edit AI suggestions. Keep original bullet visible next to AI suggestions. Phase: Phase 2-3 AI Integration — prompt engineering quality is the single most important factor.

**Secondary pitfalls to watch:**
- **DOCX Output "Corrupted File" Warnings in Word** — python-docx default template triggers "unreadable content" warning in Microsoft Word (known issue #446). Use custom DOCX template created in Word itself as base document.
- **AI Latency Makes Product Feel Broken** — OpenAI latency 1-3 seconds per call, up to 40 seconds with concurrency throttling. Use streaming responses, debounce/disable button after click, set low max_tokens (150-200 for bullets), cache aggressively, optimistic UI.
- **OpenAI Rate Limits and Cost Spiral** — 429 errors during peak usage. Implement exponential backoff, per-user rate limits, server-side request queuing, per-request cost estimator, organization-level spending caps. At 10K users/month with 10-20 AI calls each: $500-$2,000/month without caching, $150-$600 with caching.
- **Autosave Conflicts and Data Loss** — Two browser tabs editing same CV simultaneously, one tab's saves overwrite the other's. Implement optimistic concurrency control (version number or updated_at timestamp), show conflict resolution UI, use local storage as write-ahead log.

## Implications for Roadmap

Based on combined research (technical dependencies from ARCHITECTURE.md, feature dependencies from FEATURES.md, pitfall phase warnings from PITFALLS.md), here is the recommended phase structure:

### Phase 1: Foundation & Core Editor
**Rationale:** The data model (Pydantic ResumeData schema) is the single most critical artifact consumed by editor UI, preview component, autosave system, PDF templates, DOCX templates, AI service, and ATS scorer. Get this right first before building on top. The step-by-step builder and autosave are table stakes — users won't try the product without them. ATS compliance and font embedding MUST be solved in Phase 1 — they cannot be retrofitted.

**Delivers:**
- PostgreSQL schema with hybrid relational + JSONB design (flexible for edge cases)
- FastAPI auth (PyJWT + pwdlib/Argon2, email-only)
- Resume data model (Pydantic schemas shared via OpenAPI TypeScript generation)
- Resume CRUD API endpoints
- Next.js app shell with routing
- Step-by-step builder UI (all standard sections)
- Autosave system (3-layer: localStorage + debounced API + server persistence)
- Section reordering (drag-and-drop)
- Progress indicator
- Multi-CV management (create, duplicate, label)

**Addresses features:**
- Step-by-step guided builder (table stakes)
- Standard CV sections (table stakes)
- User accounts with cloud save (table stakes)
- Autosave (critical — Novoresume criticized for lacking this)
- Section reordering (expected)
- Multi-CV management (table stakes for active job seekers)
- Progress indicator (reduces abandonment)

**Avoids pitfalls:**
- Pitfall 6 (rigid data model) — flexible JSONB schema from start, supports career edge cases
- Pitfall 14 (autosave conflicts) — optimistic concurrency control, conflict resolution

**Research flag:** Standard patterns, well-documented. Skip research-phase.

---

### Phase 2: Templates & Export
**Rationale:** Templates and export depend on data model being stable. PDF/DOCX generation is complex and must solve ATS compliance and font embedding before any templates are built. Real-time HTML preview needs templates to exist (one HTML preview component per template). This is the longest dependency chain: Auth -> Data Model -> Builder UI -> Templates -> Preview -> PDF Export.

**Delivers:**
- ReportLab Platypus template engine (BaseTemplate class, template registry)
- 5-8 PDF templates (corporate, technical, creative, executive — all single-column, ATS-safe)
- Embedded TrueType fonts (all variants: regular, bold, italic, boldItalic)
- Template customization (fonts, colors, spacing, margins — constrained to ATS-safe options)
- PDF export endpoint (A4 + Letter based on user region)
- DOCX export using docxtpl (Jinja2-templated Word documents)
- Custom DOCX base template (created in Word to avoid "corrupted file" warning)
- HTML preview components (one per template, TailwindCSS approximation)
- Split-screen layout (editor left, preview right)
- "Preview as PDF" on-demand button

**Addresses features:**
- Real-time preview (table stakes — split-screen gold standard)
- Template selection 5+ templates (table stakes)
- Template customization (expected)
- PDF export (table stakes)
- DOCX export (competitive edge vs Enhancv/Novoresume)

**Uses stack:**
- ReportLab 4.4.9 (programmatic PDF generation)
- python-docx + docxtpl (DOCX generation)
- TailwindCSS 4 (preview styling)

**Implements architecture:**
- Template System (Platypus class hierarchy)
- Split-Screen Preview (HTML approximation + exact PDF on demand)
- DOCX Pipeline (docxtpl + Jinja2)

**Avoids pitfalls:**
- Pitfall 1 (PDF font rendering) — embed fonts from day one, test on Windows/macOS/Linux
- Pitfall 2 (ATS rejection) — single-column templates, no tables, standard headings as architectural constraint
- Pitfall 3 (DOCX corrupted file) — custom Word template as base document
- Pitfall 7 (ReportLab coordinate system) — use Platypus high-level engine, not raw canvas
- Pitfall 8 (A4 vs Letter) — region-aware page size, relative positioning
- Pitfall 12 (template inconsistency) — shared template engine, template contract, automated test suite
- Pitfall 13 (Markdown rendering) — strict Markdown subset, shared parser with 3 renderers
- Pitfall 15 (disappearing text) — overflow detection, allowSplitting=True
- Pitfall 17 (PDF bloat) — compression, subsetting, image optimization
- Pitfall 18 (unprofessional spacing) — typographic system, proofreading checklist

**Research flag:** Needs research-phase. ReportLab Platypus specifics, font embedding implementation, ATS parsing testing, docxtpl best practices are complex and benefit from focused research during phase planning.

---

### Phase 3: AI Features (Transparent & Human-Controlled)
**Rationale:** AI features require stable builder + content to exist. This is the PRIMARY differentiator (transparent AI with accept/reject). Bullet improvement, quality checks, role tailoring, and ATS scoring all share the same AI proxy infrastructure — build this layer once, then implement features on top. GDPR compliance for AI must be solved before launching AI features to EU users.

**Delivers:**
- FastAPI AI service with OpenAI proxy
- Tiered caching (in-memory TTLCache: generic improvements 24h, ATS scores 1h)
- Per-user rate limiting (20/minute per endpoint)
- Cost tracking and budgets
- AI bullet improvement (2-3 options, accept/reject UI, show original + suggestions side-by-side)
- AI transparency (show what changed and why: "Added quantified impact", "Replaced passive voice")
- AI tone control (conservative/modern/executive selector)
- AI quality checks (weak language, cliches, date inconsistencies, gaps — real-time inline feedback)
- AI role-based tailoring (paste JD, get keyword suggestions highlighted in context)
- ATS scoring with breakdown (formatting, keywords, section naming, bullet quality, consistency, completeness)
- Regional ATS rules (US: no photo. EU: photo expected. UK: personal statement)
- Gap detection + suggestions (detect date gaps, suggest framing: freelance, education, projects)
- OpenAI DPA signed, DPIA conducted, data minimization implemented, user consent for AI

**Addresses features:**
- AI bullet improvement with accept/reject (PRIMARY differentiator)
- AI transparency (market gap — only Upplai does this)
- Regional ATS rules (almost no competitor does this)
- AI quality checks (differentiator)
- AI tone control (unique feature)
- ATS compatibility check (table stakes)
- Gap-aware resume building (underserved need)

**Uses stack:**
- GPT-4.1-mini for CV-related tasks (superior instruction-following vs GPT-4o-mini)
- GPT-4.1-nano for high-volume simple tasks (ATS keyword matching, cliche detection)
- cachetools.TTLCache for in-memory caching
- slowapi for rate limiting

**Implements architecture:**
- AI Proxy Architecture (tiered caching, cost control, prompt engineering)
- ATS Scoring (AI-powered with regional rules)

**Avoids pitfalls:**
- Pitfall 4 (AI content flagged as AI-written) — prompt engineering for varied output, never auto-apply, naturalness check, anti-pattern list in prompts, encourage editing
- Pitfall 5 (GDPR violation) — OpenAI DPA, data minimization (send only bullet text + context, NOT PII), DPIA, user consent, consider Azure OpenAI
- Pitfall 10 (AI latency) — streaming responses, debounce button, low max_tokens, stop sequences, optimistic UI, caching
- Pitfall 11 (rate limits and cost spiral) — exponential backoff, per-user limits, request queuing, cost estimator, spending caps, aggressive caching
- Pitfall 19 (AI hallucinating) — anti-hallucination instructions in prompts, show original next to suggestions, visual diff, post-generation validation

**Research flag:** Needs research-phase. OpenAI API best practices, prompt engineering for CV domain, GDPR compliance for AI, ATS scoring algorithms, cost optimization strategies all benefit from deep research during phase planning.

---

### Phase 4: UX Polish & Onboarding
**Rationale:** These features enhance the core product but aren't blockers. Onboarding personalizes the experience and reduces drop-off but requires the builder to exist first. Undo/redo is essential once AI features exist (users try suggestions and want to revert). Custom sections and local storage backup are quality-of-life improvements that round out the product.

**Delivers:**
- Onboarding flow (career stage, industry, region questions)
- Personalized defaults based on onboarding (template selection, section order, content guidance)
- Onboarding_profiles table
- Undo/redo support (Zundo middleware for Zustand, command history stack)
- Custom sections (user-defined section names, freeform entries)
- Local storage backup (client-side fallback, syncs when connection restored)
- Smart file naming (auto-generate "John-Smith-Resume.pdf" from name + target role)
- Spell/grammar check (browser-native or simple library)

**Addresses features:**
- Onboarding flow (no competitor does career-stage-aware onboarding well — 5x better engagement)
- Undo/redo support (surprisingly few builders offer this, essential for AI workflow)
- Custom sections (critical for niche roles — Publications, Volunteering, Projects, Awards)
- Local storage backup (prevents data loss on network issues, pioneered by Reactive Resume)
- Smart file naming (small touch, big professional impression)
- Spell/grammar check (basic expectation, Novoresume criticized for lacking this)

**Uses stack:**
- Zustand + Zundo (undo/redo middleware)
- Immer (clean undo/redo snapshots)
- Browser localStorage

**Avoids pitfalls:**
- Pitfall 14 (autosave data loss) — local storage as write-ahead log

**Research flag:** Standard patterns, well-documented. Skip research-phase.

---

### Phase Ordering Rationale

**Dependency-driven order:**
- Phase 1 establishes the foundation (data model, auth, builder, autosave) that every subsequent phase depends on.
- Phase 2 cannot start until Phase 1 is complete — templates consume the data model, preview consumes templates, export consumes templates.
- Phase 3 (AI) can start after Phase 1 is done — AI features need content to improve but don't need templates to exist. However, sequencing after Phase 2 provides better testing (export CVs with AI-improved content).
- Phase 4 can run in parallel with Phase 3 or after — onboarding and undo/redo are independent of AI features.

**Pitfall-driven order:**
- Critical pitfalls (ATS compliance, font embedding, data model flexibility) are front-loaded into Phase 1-2.
- GDPR compliance for AI (Pitfall 5) blocks Phase 3 launch.
- AI content quality (Pitfall 4) requires significant prompt engineering time in Phase 3.

**Feature-driven order:**
- Table stakes features (builder, preview, templates, export, autosave, multi-CV) in Phases 1-2.
- PRIMARY differentiator (transparent AI) in Phase 3.
- SECONDARY differentiator (regional ATS rules) in Phase 3 (extends ATS scoring).
- TERTIARY differentiators (onboarding, undo/redo, custom sections) in Phase 4.

**Architecture-driven order:**
- The data model is the single most critical artifact — get this right in Phase 1 before building on top.
- Template system architecture (shared engine vs one-off templates) determines whether Phase 2 builds maintainable code or creates template inconsistency debt.
- AI proxy architecture (caching, rate limiting, cost control) must be built before first AI feature to avoid cost spirals.

### Research Flags

**Phases needing research-phase during planning:**

- **Phase 2 (Templates & Export):** ReportLab Platypus is complex. Font embedding implementation details, ATS parsing testing methodology, docxtpl best practices, Markdown rendering consistency across 3 outputs (HTML/PDF/DOCX) all benefit from focused research. Additionally, testing CVs against actual ATS systems (or building internal parser with pyresparser) requires domain expertise.

- **Phase 3 (AI Features):** OpenAI API production best practices, prompt engineering for CV domain (avoiding AI detection, preventing hallucinations, tone control), GDPR compliance for AI (DPA, DPIA, data minimization, Azure OpenAI vs OpenAI), ATS scoring algorithms, cost optimization strategies all require deep research. This is the highest-value phase and highest-risk phase — invest research time here.

**Phases with standard patterns (skip research-phase):**

- **Phase 1 (Foundation):** Next.js + FastAPI integration is well-documented. PostgreSQL JSONB patterns are proven at scale (Reactive Resume). Autosave with optimistic concurrency is a known SaaS pattern. Email auth with JWT is standard FastAPI pattern (official docs cover this). Standard patterns across the board.

- **Phase 4 (UX Polish):** Onboarding flows, undo/redo with Zustand + Zundo, localStorage backup, custom sections are all well-documented patterns. No novel integration challenges.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All technologies verified via official docs, package registries, and production usage. Next.js 16, FastAPI 0.128, ReportLab 4.4.9, python-docx 1.2.0, PostgreSQL 16+, Zustand 5.x, TailwindCSS 4.x all stable and production-ready. Version pinning strategy documented. |
| Features | HIGH | 12 competitors analyzed across 15+ review sources. Table stakes vs differentiators clearly identified. Feature dependencies mapped. Market gaps validated (AI transparency, regional rules, gap handling, honest free tier). |
| Architecture | MEDIUM-HIGH | Patterns well-established (two-service REST, hybrid relational + JSONB, ReportLab Platypus, AI proxy with caching). Reactive Resume provides proof-of-concept at scale (1.3M+ resumes). Some specifics need validation during implementation (Railway EU deployment, font embedding details, docxtpl with Word templates). |
| Pitfalls | MEDIUM-HIGH | Most critical pitfalls verified across multiple sources and official docs (ATS compliance, font embedding, DOCX corruption, GDPR+AI, AI detection risks). Moderate/minor pitfalls are based on general best practices and developer community reports. Some need validation during implementation (AI latency numbers, cost estimates, Railway memory constraints). |

**Overall confidence:** HIGH

The research is comprehensive and well-sourced. Core technologies, competitor landscape, architectural patterns, and critical risks are all verified via high-confidence sources (official docs, package registries, production case studies, industry reports). Lower-confidence areas (specific cost estimates, latency numbers, Railway constraints) are flagged for validation during implementation but do not affect strategic direction.

### Gaps to Address

**Gaps requiring validation during implementation:**

- **Railway EU-West deployment specifics:** Verify during Phase 1 setup that Railway supports EU-West region for both compute and PostgreSQL. Confirm DPA covers data residency requirements. Validate latency for US users (~100-150ms estimate).

- **ATS parsing testing methodology:** Build or integrate an ATS parser (pyresparser or similar) to validate exported CVs during Phase 2. Alternatively, manual testing with actual ATS systems (Workday, Lever, Greenhouse demo accounts).

- **OpenAI inference residency:** As of Jan 2026, OpenAI EU data residency only covers data at rest, not inference processing. Monitor OpenAI changelog for inference residency launch. Consider Azure OpenAI if EU-only inference is required before OpenAI launches it.

- **AI cost estimates:** $5-15/month difference between GPT-4o-mini and GPT-4.1-mini is based on typical workload assumptions (500-1000 tokens per call, 10-20 calls per user session). Validate with real usage patterns in Phase 3 alpha/beta testing.

- **Font file licensing:** Confirm licensing for embedded fonts (Inter, Roboto, Source Sans Pro, Liberation Sans are open-source but verify redistribution terms). Bundle font files with application legally.

- **DOCX template creation:** Design custom Word templates for 5-8 templates to avoid python-docx "corrupted file" warning. This is manual design work in Microsoft Word — budget time for this in Phase 2.

**Gaps acceptable for V1 (defer to later validation):**

- **Multi-region deployment:** Single EU-West deployment is sufficient for V1. Monitor US user latency in production. Geo-routing (separate US-East deployment) can be added in V2 if needed.

- **Redis for AI caching:** In-memory TTLCache is sufficient for V1 (single FastAPI instance). Move to Redis only if horizontal scaling (multiple workers) is needed.

- **AI model fallbacks:** GPT-4.1-mini is the primary model. If quality proves insufficient for specific tasks, GPT-4o (full model) can be used selectively. Build model selection logic in Phase 3 after testing GPT-4.1-mini quality.

## Sources

### Primary (HIGH confidence)

**Official Documentation:**
- [Next.js 16 Blog Post](https://nextjs.org/blog/next-16) — Next.js 16 features, Oct 2025
- [Tailwind CSS v4.0 Blog Post](https://tailwindcss.com/blog/tailwindcss-v4) — Tailwind v4 release, Jan 2025
- [FastAPI Release Notes](https://fastapi.tiangolo.com/release-notes/) — FastAPI 0.128 verification
- [FastAPI OAuth2 JWT Tutorial](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/) — Auth guide (PyJWT + pwdlib)
- [SQLModel Documentation](https://sqlmodel.tiangolo.com/) — ORM patterns
- [ReportLab User Guide v4.4.9](https://docs.reportlab.com/reportlab/userguide/) — PDF generation, Platypus, font embedding
- [python-docx Documentation v1.2.0](https://python-docx.readthedocs.io/) — DOCX generation
- [python-docx-template docs](https://docxtpl.readthedocs.io/) — Jinja2 templating for DOCX
- [OpenAI Models](https://platform.openai.com/docs/models/) — GPT-4.1-mini, GPT-4.1-nano specs
- [OpenAI Pricing](https://openai.com/api/pricing/) — Model pricing Jan 2026
- [OpenAI Rate Limits](https://platform.openai.com/docs/guides/rate-limits/) — RPM/TPM limits
- [OpenAI Production Best Practices](https://platform.openai.com/docs/guides/production-best-practices/) — Error handling, monitoring
- [OpenAI Data Processing Addendum](https://openai.com/policies/data-processing-addendum/) — DPA terms
- [OpenAI Data Residency for API](https://help.openai.com/en/articles/10503543-data-residency-for-the-openai-api) — EU residency limitations
- [Railway Deployment Regions](https://docs.railway.com/reference/deployment-regions) — EU-West support
- [Railway Compliance docs](https://docs.railway.com/maturity/compliance) — GDPR, SOC 2
- [Railway DPA](https://railway.com/legal/dpa) — Data processing agreement
- [JSON Resume Schema](https://jsonresume.org/schema) — CV data model reference

**Package Registries (version verification):**
- [ReportLab v4.4.9 on PyPI](https://pypi.org/project/reportlab/) — Jan 2026
- [FastAPI v0.128.0 on PyPI](https://pypi.org/project/fastapi/) — Dec 2025
- [SQLModel v0.0.31 on PyPI](https://pypi.org/project/sqlmodel/)
- [Alembic v1.18.2 on PyPI](https://pypi.org/project/alembic/) — Jan 2026
- [Next.js v16.1.2 on npm](https://www.npmjs.com/package/next)
- [Zustand v5.0.10 on npm](https://www.npmjs.com/package/zustand)
- [Zod v4.3.5 on npm](https://www.npmjs.com/package/zod)

### Secondary (MEDIUM confidence)

**Competitor Analysis:**
- [Resume.io](https://resume.io/) — Official site
- [Novoresume](https://novoresume.com/) — Official site
- [Enhancv](https://enhancv.com/) — Official site
- [Kickresume](https://www.kickresume.com/) — Official site
- [FlowCV](https://flowcv.com/) — Official site
- [Teal](https://www.tealhq.com/) — Official site
- [Rezi](https://www.rezi.ai/) — Official site
- [Reactive Resume](https://rxresu.me/) — Open source, GitHub
- [PitchMeAI - Resume.io Review 2026](https://pitchmeai.com/blog/resume-io-full-review-pros-cons)
- [PitchMeAI - Enhancv Review 2026](https://pitchmeai.com/blog/enhancv-review-pros-cons)
- [Upplai - 15 Best Resume Builders 2026](https://uppl.ai/best-resume-builders/)
- [Teal - 11 Best Resume Builders 2026](https://www.tealhq.com/post/best-resume-builders)

**Industry/Market Data:**
- [PR Newswire - ATS Anxiety at 77%](https://www.prnewswire.com/news-releases/resumes-are-getting-longer-not-clearer-as-ats-anxiety-hits-77-302666925.html)
- [TopCV - Resume vs CV Differences by Country 2026](https://www.topcv.io/blog/resume-vs-cv-differences-by-country-2026)
- [Jobscan ATS Formatting Mistakes](https://www.jobscan.co/blog/ats-formatting-mistakes/)
- [Careerflow ATS Resume Mistakes 2026](https://www.careerflow.ai/blog/ats-resume-mistakes-to-avoid)

**Technical Implementation:**
- [Reactive Resume GitHub](https://github.com/AmruthPillai/Reactive-Resume) — 1.3M resumes, JSONB patterns
- [AWS: PostgreSQL as JSON DB](https://aws.amazon.com/blogs/database/postgresql-as-a-json-database-advanced-patterns-and-best-practices/)
- [FastAPI + OpenAI Integration Guide](https://blog.sparrow.so/harnessing-fastapi-openai-full-stack-development/)
- [Autosave with React Hooks](https://www.synthace.com/blog/autosave-with-react-hooks)

### Tertiary (LOW-MEDIUM confidence, flagged for validation)

- Railway EU data residency capabilities — verify during Phase 1 setup
- SQLModel production readiness at scale — 0.0.x versioning is concerning despite wide usage
- @uiw/react-md-editor vs custom textarea + react-markdown — evaluate during Phase 1
- AI cost estimates ($5-15/month difference) — validate with real usage patterns in Phase 3
- ATS parser integration (pyresparser) — research specific implementation during Phase 2
- Font file licensing for redistribution — verify before bundling with application

---

**Research completed:** 2026-01-29
**Ready for roadmap:** Yes
