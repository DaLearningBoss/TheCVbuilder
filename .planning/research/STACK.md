# Technology Stack

**Project:** TheCVbuilder
**Researched:** 2026-01-29
**Research Mode:** Ecosystem (stack dimension)
**Overall Confidence:** HIGH

---

## Verdict on Proposed Stack

The proposed stack (Next.js + FastAPI + PostgreSQL + TailwindCSS + ReportLab + python-docx + OpenAI GPT-4o-mini + Railway) is **sound and well-suited** for this project. Every choice has clear rationale and the technologies work well together. However, research uncovered several optimizations and one notable concern (auth library choice) that should be addressed. The recommendations below refine rather than replace the proposed stack.

---

## Recommended Stack

### Frontend Framework

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| Next.js | 16.x (latest 16.1.2) | Full-stack React framework | HIGH | Stable, Turbopack is now default bundler (faster builds), React Compiler auto-memoizes components, Cache Components for explicit caching. React 19.2 included with View Transitions. The standard choice for production React apps in 2026. |
| React | 19.2 (via Next.js 16) | UI library | HIGH | Ships with Next.js 16. View Transitions, useEffectEvent, Activity API. |
| TypeScript | 5.5+ | Type safety | HIGH | Required by Zod v4, well-integrated with Next.js 16. |

### Frontend UI & Styling

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| Tailwind CSS | 4.x (latest 4.1.18) | Utility-first CSS | HIGH | Major rewrite: CSS-first config (no tailwind.config.js), 40-60% faster builds, automatic content detection, OKLCH color palette, native container queries. Browser support: Safari 16.4+, Chrome 111+, Firefox 128+. |
| shadcn/ui | latest | Component library | HIGH | Not a dependency -- copy-paste components built on Radix UI primitives. Updated for Tailwind v4 and React 19. Uses OKLCH colors, tw-animate-css, data-slot attributes. The most popular React component approach in 2025-2026 alongside MUI. Since components are copied into the project, you own and customize them fully. |
| tw-animate-css | latest | Animation utilities | HIGH | Replaces deprecated tailwindcss-animate for Tailwind v4. Installed by default with shadcn/ui. |

**NOTE on shadcn/ui risk:** Radix UI (the foundation for shadcn/ui) may see reduced maintenance. React Aria and Base UI are emerging alternatives. Since shadcn/ui components are copy-pasted into your project, this risk is mitigable -- you can gradually swap primitives without rewriting your UI. Monitor this during development.

### Frontend State Management & Forms

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| Zustand | 5.x (latest 5.0.10) | Global state management | HIGH | 14M+ weekly downloads. Lightweight, no providers needed, works with Next.js App Router (use client components). Perfect for multi-step form state, CV data management. Built-in immer middleware for mutable-style updates. |
| Zundo | latest | Undo/redo middleware for Zustand | HIGH | Purpose-built temporal middleware: undo(), redo(), clear(). Under 700 bytes. Pairs naturally with Zustand + Immer -- each state change produces a clean snapshot stored in history stack. Essential for the CV builder undo/redo requirement. |
| Immer | latest (via Zustand middleware) | Immutable state updates | HIGH | Built into Zustand as middleware. Write mutable-style updates, get immutable state. Critical for clean undo/redo snapshots with Zundo. |
| React Hook Form | 7.x (latest 7.71.1) | Form validation & field management | HIGH | 7M+ weekly downloads. Minimal re-renders via uncontrolled components. Pairs with Zod for schema validation. The standard for complex forms in React. Use for individual step forms within the multi-step builder. |
| Zod | 4.x (latest 4.3.5) | Schema validation | HIGH | Major v4 release: 14x faster string parsing, 57% smaller bundle. New z.xor() for exclusive unions. @zod/mini at 1.9KB gzipped for lighter validation. Share validation schemas between frontend and inform backend Pydantic models. |

**Multi-step form architecture:** Use Zustand for cross-step state persistence, React Hook Form for per-step field validation, and Zod for schema definitions. This is the prevailing pattern in 2025-2026 and matches the project's step-by-step builder requirement.

### Frontend Data Fetching

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| TanStack Query | 5.x (latest 5.90.19) | Server state management | HIGH | Caching, background updates, stale-while-revalidate, optimistic UI, request deduplication. Works with Next.js App Router and Server Components (prefetch on server, hydrate on client). Teams report 40-70% faster initial loads with this hybrid RSC + TanStack Query pattern. |

### Frontend Markdown

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| @uiw/react-md-editor | latest | Markdown editor for bullet points | MEDIUM | Lightweight (~4.6KB gzipped), textarea-based (no heavy editor dependency). Good enough for bullet point editing. Alternative: build a custom editor with react-markdown + textarea for full control. Do NOT use MDXEditor (851KB gzipped, overkill for bullet points). |
| react-markdown | latest | Markdown rendering in preview | HIGH | Standard React markdown renderer. Use with @tailwindcss/typography for styling. Add rehype-sanitize for XSS protection. |

**NOTE:** For bullet point editing, a simple textarea with markdown preview may suffice and avoid the bundle overhead of a full editor. The project needs markdown for bullet formatting (bold, italic, lists) -- not full document editing. Consider a custom solution first.

### Backend Framework

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| FastAPI | 0.128.x (latest 0.128.0) | Python API backend | HIGH | 94K+ GitHub stars, 202M+ monthly PyPI downloads. Async by default, auto-generated OpenAPI docs, Pydantic v2 integration, dependency injection for auth. Ideal for the AI proxy, PDF/DOCX generation, and ATS scoring endpoints. Python ecosystem gives native access to ReportLab and python-docx. |
| Uvicorn | latest | ASGI server | HIGH | Standard ASGI server for FastAPI. Production-ready with workers. |
| Python | 3.12+ | Runtime | HIGH | FastAPI 0.128 requires Python 3.10+. Use 3.12 for best performance (significant speed improvements). Railway supports Python 3.12. |

### Backend Data Validation

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| Pydantic | 2.12.x (latest 2.12.5) | Data validation & serialization | HIGH | Ships with FastAPI. Type-safe request/response models. v2 is mature with major performance improvements. Supports exclude_if, ValidateAs, temporal type handling. |

### Backend ORM & Database

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| SQLModel | 0.0.31 | ORM (SQLAlchemy + Pydantic bridge) | MEDIUM | Created by FastAPI's author. Single model definition serves as both SQLAlchemy model and Pydantic schema -- eliminates duplicate model definitions. Built on SQLAlchemy 2.0 + Pydantic v2. |
| SQLAlchemy | 2.0.x (latest 2.0.46) | Database toolkit (underlying SQLModel) | HIGH | Industry standard Python ORM. Full async support, Cython-accelerated. SQLModel uses this underneath. |
| Alembic | 1.18.x (latest 1.18.2) | Database migrations | HIGH | The standard migration tool for SQLAlchemy. Auto-generates migration scripts from model changes. PEP 621 support for pyproject.toml config. SQLAlchemy 2.1 compatible. |
| PostgreSQL | 16+ | Primary database | HIGH | The standard relational database choice. Excellent JSON support for flexible CV data structures. Railway provisions PostgreSQL instantly. |
| asyncpg | latest | Async PostgreSQL driver | HIGH | High-performance async PostgreSQL driver for Python. Use with SQLAlchemy async engine. |

**SQLModel vs raw SQLAlchemy:** SQLModel reduces boilerplate significantly in FastAPI projects (one model = DB schema + API schema). The 0.0.x versioning is misleading -- it is production-used and maintained by FastAPI's author. However, for complex queries, you can always drop down to raw SQLAlchemy since SQLModel models ARE SQLAlchemy models. If the team is already experienced with SQLAlchemy, using it directly with separate Pydantic schemas is also valid.

### Backend Authentication

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| PyJWT | latest | JWT encoding/decoding | HIGH | Now officially recommended by FastAPI (replacing python-jose which is abandoned). Lightweight, actively maintained. Install with pyjwt[crypto] if RSA/ECDSA needed. |
| pwdlib | latest | Password hashing | HIGH | Replaces abandoned passlib. Officially recommended by FastAPI docs. Uses Argon2 by default (recommended by OWASP over bcrypt). Install with pwdlib[argon2]. |

**Auth architecture for this project:** Since the project uses email-only auth (no OAuth in V1), the simplest and most reliable approach is:
1. FastAPI issues and verifies JWTs directly (no NextAuth/Better Auth needed on frontend)
2. Store JWT in HTTP-only secure cookies
3. Next.js middleware checks cookie existence for route protection
4. FastAPI validates JWT on every API request via dependency injection

This avoids the complexity and ecosystem churn of NextAuth/Auth.js/Better Auth for a simple email+password auth system. NextAuth (now Better Auth) is primarily valuable for OAuth provider management -- unnecessary for V1.

### Backend PDF Generation

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| ReportLab | 4.4.x (latest 4.4.9) | PDF generation | HIGH | Production-stable, actively maintained (monthly releases). Full programmatic control over layout -- essential for pixel-perfect CV templates. Fast (C-accelerated). Supports embedded fonts, tables, precise positioning. Powers Wikipedia's PDF export. |

**ReportLab vs WeasyPrint for CVs:**

This is the most nuanced stack decision. Both are viable, but they suit different approaches:

| Criterion | ReportLab | WeasyPrint |
|-----------|-----------|------------|
| Approach | Programmatic (Python DSL) | HTML/CSS to PDF |
| Learning curve | Steeper | Easier (web skills) |
| Layout precision | Pixel-perfect | CSS-limited |
| Performance | Faster (C extension) | Slower |
| Font embedding | Full control | Full control |
| Template maintenance | Python code | HTML/CSS templates |
| ATS compatibility | Full control over structure | May produce complex PDF internals |

**Recommendation: Stick with ReportLab.** For a CV builder with 8+ templates requiring precise, consistent formatting across all templates, programmatic control is more valuable than HTML/CSS convenience. ReportLab gives you exact control over element positioning, font metrics, and PDF structure -- critical for ATS compatibility. The steeper learning curve pays off in template fidelity and maintainability. WeasyPrint would be better if you had 1-2 simple templates and wanted rapid prototyping.

**Alternative consideration:** Some resume builders (like Reactive Resume) use a headless browser (Gotenberg/Chromium) to render HTML to PDF. This approach uses the same HTML for preview and PDF export, eliminating the "preview doesn't match export" problem. However, it adds infrastructure complexity (headless browser service), is slower, and gives less control over PDF internals for ATS optimization. Not recommended for this project.

### Backend DOCX Generation

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| python-docx | 1.2.0 | DOCX generation | HIGH | 1.3M weekly downloads, key ecosystem project. The only serious Python library for creating Word documents. Stable at v1.2.0. No real alternatives exist. |

### Backend AI Integration

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| openai (Python SDK) | latest | OpenAI API client | HIGH | Official Python SDK. Supports Chat Completions API, async via AsyncOpenAI, structured outputs. Updated Jan 27, 2026. |

**AI Model Recommendation:**

The project proposes GPT-4o-mini. Research reveals a better option exists:

| Model | Input $/1M tokens | Output $/1M tokens | Context | Knowledge Cutoff | Best For |
|-------|-------------------|--------------------|---------|--------------------|----------|
| GPT-4o-mini | $0.15 | $0.60 | 128K | Oct 2023 | Cheapest per-token |
| GPT-4.1-nano | $0.10 | $0.40 | 1M | Jun 2024 | Cheapest overall, fastest, classification |
| GPT-4.1-mini | $0.40 | $1.60 | 1M | Jun 2024 | Best quality for the price, superior instruction following |

**Recommendation: Use GPT-4.1-mini for CV-related tasks.** Despite costing ~2.7x more per token than GPT-4o-mini, it offers substantially better instruction-following (critical for structured CV rewrites), more recent knowledge, and 1M context window. For a CV builder, the quality of AI suggestions directly impacts product value. At typical CV workloads (short prompts, ~500-1000 tokens per call), the absolute cost difference is negligible -- perhaps $5-15/month more at moderate usage.

**Use GPT-4.1-nano** for high-volume, simpler tasks like ATS keyword matching, cliche detection, and basic classification where speed matters more than nuanced writing quality. This creates a two-tier model strategy that optimizes both quality and cost.

**Fallback:** Keep GPT-4o-mini as a fallback option. If GPT-4.1-mini quality proves insufficient for specific tasks, GPT-4o (the full model) can be used selectively.

### Infrastructure & Deployment

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| Railway | -- | Hosting platform | MEDIUM | Provisions PostgreSQL, deploys containers, auto-HTTPS, private networking between services. Usage-based pricing fits the budget. Supports both Next.js and FastAPI deployment. One platform simplifies DevOps. |

**Railway considerations:**
- Railway charges based on actual usage (RAM/CPU hours + storage). This is cost-effective for early-stage projects with variable traffic.
- Both Next.js and FastAPI deploy as separate services within the same Railway project, communicating via private networking.
- PostgreSQL is provisioned instantly with automatic backups.
- **EU data residency requirement:** Railway supports deploying to EU regions (eu-west). This satisfies the GDPR data residency constraint. Verify this during setup -- you may need separate Railway projects for EU and US deployments.
- **Alternative to consider:** Vercel for Next.js frontend + Railway for FastAPI + PostgreSQL. Vercel optimizes Next.js hosting (edge functions, ISR, etc.) better than Railway. However, this adds deployment complexity. For V1, all-Railway is simpler and sufficient.

### Development Tooling

| Technology | Version | Purpose | Confidence | Why |
|------------|---------|---------|------------|-----|
| uv | latest | Python package manager | MEDIUM | FastAPI team now recommends uv for managing FastAPI projects. Faster than pip, better dependency resolution. Modern replacement for pip + venv. |
| pnpm | latest | Node.js package manager | MEDIUM | Faster and more disk-efficient than npm. Well-supported by Next.js and Railway. |
| Docker | -- | Containerization (optional) | MEDIUM | Useful for local development parity and Railway deployment. Not strictly required since Railway can build from source. |

---

## Supporting Libraries Summary

### Frontend (npm)

```bash
# Core
pnpm add next@latest react@latest react-dom@latest

# UI & Styling
pnpm add tailwindcss@latest @tailwindcss/postcss@latest
# shadcn/ui: npx shadcn@latest init (installs components on demand)

# State Management
pnpm add zustand zundo immer

# Forms & Validation
pnpm add react-hook-form zod @hookform/resolvers

# Data Fetching
pnpm add @tanstack/react-query

# Markdown
pnpm add react-markdown rehype-sanitize

# Dev dependencies
pnpm add -D typescript @types/react @types/node tw-animate-css
```

### Backend (Python)

```bash
# Using uv (recommended) or pip
uv add fastapi uvicorn[standard] sqlmodel alembic asyncpg
uv add pydantic pydantic-settings
uv add pyjwt[crypto] pwdlib[argon2]
uv add reportlab python-docx
uv add openai
uv add python-multipart  # for form data
uv add httpx  # for async HTTP requests

# Dev dependencies
uv add --dev pytest pytest-asyncio ruff mypy
```

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Frontend framework | Next.js 16 | Remix, SvelteKit | Next.js has the largest ecosystem, best hosting options, and React dominates the job market. Remix is good but smaller community. SvelteKit would require learning Svelte. |
| Styling | Tailwind CSS 4 | Styled Components, CSS Modules | Tailwind v4 is faster, co-locates styles with markup, excellent DX with shadcn/ui. Styled Components adds runtime overhead. CSS Modules work but are more verbose. |
| Component library | shadcn/ui (Radix) | MUI, Ant Design, Chakra | shadcn/ui gives ownership of components (copy-paste, not dependency). MUI is opinionated and heavy. Ant Design is enterprise-focused. Chakra is similar philosophy but less popular in 2026. |
| State management | Zustand | Redux Toolkit, Jotai, XState | Zustand is simpler than Redux (no reducers/actions boilerplate), lighter than RTK, has better undo/redo support via Zundo. Jotai is atomic (better for independent pieces of state). XState is for complex state machines (overkill here). |
| Forms | React Hook Form | Formik, TanStack Form | RHF has minimal re-renders, largest ecosystem. Formik is legacy. TanStack Form is newer and promising but smaller community. |
| Backend framework | FastAPI | Django, Flask, Express.js | FastAPI is async-first, has auto-docs, Pydantic integration. Django is heavier (brings ORM, admin, template engine -- mostly unused here). Flask lacks async and modern features. Express.js would mean all-JavaScript but loses Python PDF/DOCX ecosystem. |
| ORM | SQLModel | SQLAlchemy direct, Prisma (Python), Tortoise | SQLModel eliminates Pydantic/SQLAlchemy model duplication. Pure SQLAlchemy is more verbose but more mature. Prisma for Python is experimental. Tortoise is less popular. |
| PDF generation | ReportLab | WeasyPrint, FPDF2, Playwright | ReportLab gives pixel-perfect control for CV templates. WeasyPrint is easier but less precise. FPDF2 is simpler but less capable. Playwright (headless browser) adds infrastructure overhead. |
| DOCX generation | python-docx | docxtpl, docx-template | python-docx is the standard. docxtpl wraps python-docx with Jinja2 templating -- useful for simple templates but less control. Since we need programmatic DOCX generation matching our PDF templates, python-docx's lower-level API is preferred. |
| AI model | GPT-4.1-mini | GPT-4o-mini, GPT-4.1-nano, Claude | GPT-4.1-mini offers the best quality-to-price ratio for CV writing tasks. GPT-4o-mini is cheaper but worse instruction-following. GPT-4.1-nano is cheapest but for simpler tasks. Claude Sonnet could be an alternative but adds vendor complexity. |
| Auth (frontend) | Custom JWT (FastAPI-issued) | NextAuth/Better Auth, Clerk, Auth0 | Email-only auth in V1 doesn't need OAuth middleware. NextAuth/Auth.js has been absorbed by Better Auth (ecosystem churn risk). Clerk/Auth0 add cost and vendor lock-in. Custom JWT is simplest for email+password. |
| Auth (password) | pwdlib + Argon2 | passlib + bcrypt | passlib is abandoned, breaks on Python 3.13+. pwdlib is the official FastAPI replacement. Argon2 is OWASP-recommended over bcrypt. |
| JWT library | PyJWT | python-jose, authlib | python-jose is abandoned. PyJWT is now officially recommended by FastAPI. authlib is more feature-rich but heavier (needed for JWE, not needed here). |
| Hosting | Railway | Vercel + Railway, Fly.io, Render | All-Railway simplifies deployment for V1. Vercel would optimize Next.js but splits infrastructure. Fly.io is similar to Railway but less polished DX. Render is comparable but Railway has better template marketplace and DX. |

---

## What NOT to Use

| Technology | Why Not |
|------------|---------|
| passlib | Abandoned. Breaks on Python 3.13+. Use pwdlib instead. |
| python-jose | Abandoned (last real release 3+ years ago). Use PyJWT instead. |
| NextAuth.js / Auth.js | Main maintainer quit Jan 2025. Project absorbed by Better Auth Sep 2025. v5 never left beta. For email-only auth, custom JWT is simpler and avoids this ecosystem risk. |
| tailwindcss-animate | Deprecated for Tailwind v4. Use tw-animate-css instead. |
| Formik | Legacy React form library. React Hook Form is the modern standard. |
| Redux | Unnecessary complexity for this project's state needs. Zustand is simpler and sufficient. |
| WYSIWYG editors (Draft.js, Slate, TipTap) | Overkill for bullet point markdown editing. Use a lightweight markdown editor or plain textarea + preview. |
| MDXEditor | 851KB gzipped. Overkill for CV bullet editing. |
| Prisma (for Python) | Experimental, not production-ready in Python. Use SQLModel or SQLAlchemy. |
| MongoDB | Relational data (users, CVs, sections, templates) fits PostgreSQL naturally. MongoDB's flexibility is not needed and would complicate queries. |
| Browserless/Gotenberg | Headless browser PDF generation adds infrastructure complexity. ReportLab is faster and gives more control. |

---

## Key Version Pinning Strategy

Pin major versions, allow minor/patch updates:

**Frontend (package.json):**
```json
{
  "next": "^16.1.0",
  "react": "^19.0.0",
  "tailwindcss": "^4.1.0",
  "zustand": "^5.0.0",
  "react-hook-form": "^7.71.0",
  "zod": "^4.3.0",
  "@tanstack/react-query": "^5.90.0"
}
```

**Backend (pyproject.toml):**
```toml
[project]
dependencies = [
    "fastapi>=0.128.0,<1.0",
    "uvicorn[standard]>=0.27.0",
    "sqlmodel>=0.0.31",
    "sqlalchemy>=2.0.46",
    "alembic>=1.18.0",
    "asyncpg>=0.30.0",
    "pydantic>=2.12.0",
    "pydantic-settings>=2.0.0",
    "pyjwt[crypto]>=2.9.0",
    "pwdlib[argon2]>=0.2.0",
    "reportlab>=4.4.0",
    "python-docx>=1.2.0",
    "openai>=1.60.0",
    "python-multipart>=0.0.9",
    "httpx>=0.28.0",
]
```

---

## Architecture Implications

The stack naturally divides into two services:

1. **Next.js Frontend Service** -- Handles all client rendering, route management, static assets, and Server Components. Calls FastAPI backend for all data operations and AI features.

2. **FastAPI Backend Service** -- Handles auth, CV CRUD, AI proxy, PDF generation, DOCX generation, ATS scoring. Connects to PostgreSQL.

These communicate via REST API over Railway's private networking (low latency, no public internet traversal).

---

## Sources

### Official Documentation (HIGH confidence)
- [Next.js 16 Blog Post](https://nextjs.org/blog/next-16) -- Next.js 16 features, Oct 2025
- [Next.js 16.1 Blog Post](https://nextjs.org/blog/next-16-1) -- Next.js 16.1 features
- [Tailwind CSS v4.0 Blog Post](https://tailwindcss.com/blog/tailwindcss-v4) -- Tailwind v4 release, Jan 2025
- [shadcn/ui Tailwind v4 Guide](https://ui.shadcn.com/docs/tailwind-v4) -- shadcn/ui + TW4 changes
- [FastAPI Release Notes](https://fastapi.tiangolo.com/release-notes/) -- FastAPI version history
- [FastAPI OAuth2 JWT Tutorial](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/) -- Official auth guide (now uses PyJWT + pwdlib)
- [SQLModel Documentation](https://sqlmodel.tiangolo.com/) -- SQLModel official docs
- [Alembic Documentation](https://alembic.sqlalchemy.org/en/latest/) -- Alembic v1.18 docs
- [Zod v4 Release Notes](https://zod.dev/v4) -- Zod v4 features
- [OpenAI Models](https://platform.openai.com/docs/models/) -- GPT-4.1-mini, GPT-4.1-nano specs
- [OpenAI Pricing](https://openai.com/api/pricing/) -- Current model pricing
- [Railway FastAPI Guide](https://docs.railway.com/guides/fastapi) -- FastAPI deployment on Railway

### PyPI / npm (HIGH confidence, version verification)
- [ReportLab on PyPI](https://pypi.org/project/reportlab/) -- v4.4.9, Jan 2026
- [python-docx on PyPI](https://pypi.org/project/python-docx/) -- v1.2.0
- [FastAPI on PyPI](https://pypi.org/project/fastapi/) -- v0.128.0, Dec 2025
- [SQLModel on PyPI](https://pypi.org/project/sqlmodel/) -- v0.0.31
- [Alembic on PyPI](https://pypi.org/project/alembic/) -- v1.18.2, Jan 2026
- [Pydantic on PyPI](https://pypi.org/project/pydantic/) -- v2.12.5
- [WeasyPrint on PyPI](https://pypi.org/project/weasyprint/) -- v68.0, Jan 2026
- [Next.js on npm](https://www.npmjs.com/package/next) -- v16.1.2
- [Zustand on npm](https://www.npmjs.com/package/zustand) -- v5.0.10
- [Zod on npm](https://www.npmjs.com/package/zod) -- v4.3.5
- [React Hook Form on npm](https://www.npmjs.com/package/react-hook-form) -- v7.71.1
- [TanStack Query on npm](https://www.npmjs.com/package/@tanstack/react-query) -- v5.90.19

### Community Research (MEDIUM confidence)
- [Composable Form Handling in 2025](https://makersden.io/blog/composable-form-handling-in-2025-react-hook-form-tanstack-form-and-beyond) -- Form library comparison
- [Reactive Resume GitHub](https://github.com/AmruthPillai/Reactive-Resume) -- Competitor tech stack analysis
- [Reactive Resume Tech Stack Docs](https://docs.rxresu.me/engineering/tech-stack) -- Detailed stack breakdown
- [GPT-4.1 Mini vs GPT-4o Mini](https://docsbot.ai/models/compare/gpt-4o-mini/gpt-4-1-mini) -- Model comparison
- [GPT-4.1 Nano vs GPT-4o Mini](https://docsbot.ai/models/compare/gpt-4-1-nano/gpt-4o-mini) -- Budget model comparison
- [Auth.js joins Better Auth](https://www.better-auth.com/blog/authjs-joins-better-auth) -- NextAuth/Auth.js status
- [FastAPI Discussion: python-jose abandonment](https://github.com/fastapi/fastapi/discussions/11345) -- JWT library recommendation
- [pwdlib introduction](https://www.francoisvoron.com/blog/introducing-pwdlib-a-modern-password-hash-helper-for-python) -- Password hashing modernization
- [Zundo GitHub](https://github.com/charkour/zundo) -- Undo/redo for Zustand
- [Python PDF Generation Comparison (2025)](https://templated.io/blog/generate-pdfs-in-python-with-libraries/) -- PDF library landscape
- [Railway vs Render (2026)](https://northflank.com/blog/railway-vs-render) -- Hosting platform comparison

### LOW Confidence (needs validation)
- Railway EU data residency capabilities -- Verify during setup that Railway supports eu-west region for both compute and PostgreSQL
- SQLModel production readiness at scale -- 0.0.x versioning is concerning despite wide usage. Validate with production load testing.
- @uiw/react-md-editor as the markdown editor choice -- May need evaluation against a custom textarea + react-markdown approach during implementation
