# Architecture Patterns

**Domain:** CV/Resume builder web application
**Researched:** 2026-01-29
**Confidence:** MEDIUM-HIGH (patterns well-established, specifics verified via multiple sources)

## System Overview

TheCVbuilder is a two-service architecture: a Next.js frontend (UI, routing, auth pages) communicating with a FastAPI backend (AI proxy, document generation, ATS scoring, data persistence) over REST, backed by PostgreSQL on Railway.

```
+---------------------------+         +-------------------------------+
|   Next.js Frontend        |         |   FastAPI Backend              |
|   (Railway Service 1)     |         |   (Railway Service 2)          |
|                           |  REST   |                                |
|   - Step-by-step builder  |-------->|   - Auth (email/password)      |
|   - Split-screen preview  |<--------|   - CV CRUD + autosave         |
|   - Template rendering    |         |   - AI proxy (OpenAI)          |
|   - Markdown editing      |         |   - PDF gen (ReportLab)        |
|   - Local storage backup  |         |   - DOCX gen (python-docx)     |
|   - Onboarding flow       |         |   - ATS scoring                |
|                           |         |   - Template definitions       |
+---------------------------+         +-------------------------------+
                                                    |
                                                    v
                                      +-----------------------------+
                                      |   PostgreSQL                 |
                                      |   (Railway Database)         |
                                      |                              |
                                      |   - users                    |
                                      |   - resumes (JSONB sections) |
                                      |   - ai_cache                 |
                                      |   - onboarding_profiles      |
                                      +-----------------------------+
```

---

## Component Boundaries

| Component | Responsibility | Communicates With | Technology |
|-----------|---------------|-------------------|------------|
| **Next.js App** | UI rendering, routing, client state, local storage backup, HTML preview | FastAPI (REST), Browser localStorage | Next.js 14+, TailwindCSS, React |
| **FastAPI API** | Business logic, auth, AI proxy, document generation, ATS scoring | PostgreSQL, OpenAI API, Next.js frontend | FastAPI, Pydantic, SQLAlchemy/asyncpg |
| **PostgreSQL** | Persistent storage for users, resumes, AI cache, onboarding data | FastAPI only (never direct from frontend) | PostgreSQL 15+ with JSONB |
| **OpenAI API** | LLM inference for bullet rewriting, JD tailoring, ATS scoring | FastAPI only (proxied, never from frontend) | GPT-4o-mini via API |
| **Railway Platform** | Hosting, networking, volumes, deployment | All services | Railway Pro plan |

**Critical boundary rule:** The frontend NEVER talks to PostgreSQL or OpenAI directly. All data and AI access flows through FastAPI. This provides a single security perimeter, cost control (rate limiting), and caching layer.

---

## Data Flow

### 1. CV Editing Flow (Primary Path)

```
User types in editor
       |
       v
React state updates (immediate)
       |
       +---> HTML preview re-renders (instant, client-side)
       |
       v
Debounced autosave (500ms idle)
       |
       v
POST /api/resumes/{id}/autosave --> FastAPI
       |
       v
FastAPI validates + writes to PostgreSQL (JSONB partial update)
       |
       v
Response: { saved: true, updated_at: "..." }
       |
       v
Local storage backup updated (fallback)
```

### 2. AI Feature Flow

```
User clicks "Improve bullet"
       |
       v
POST /api/ai/improve-bullet
  { text: "...", context: "...", tone: "modern" }
       |
       v
FastAPI checks cache (Redis or in-memory)
  - Cache HIT (generic improvement) --> return cached
  - Cache MISS --> continue
       |
       v
FastAPI calls OpenAI GPT-4o-mini
  { messages: [...], temperature: 0.7 }
       |
       v
FastAPI caches result (if generic), returns to frontend
  { suggestions: ["option1", "option2", "option3"] }
       |
       v
User picks one or keeps original
```

### 3. PDF Export Flow

```
User clicks "Export PDF"
       |
       v
POST /api/resumes/{id}/export/pdf
  { template_id: "corporate-1" }
       |
       v
FastAPI loads resume data from PostgreSQL
       |
       v
Template engine: Python class maps template_id to ReportLab layout
       |
       v
ReportLab Platypus builds flowables (Paragraphs, Tables, Spacers)
       |
       v
PDF rendered to BytesIO buffer
       |
       v
Response: application/pdf binary stream
       |
       v
Browser triggers download
```

### 4. ATS Scoring Flow

```
User clicks "Check ATS Score"
  (optionally pastes job description)
       |
       v
POST /api/ai/ats-score
  { resume_data: {...}, job_description: "..." (optional) }
       |
       v
FastAPI constructs scoring prompt
  - Without JD: generic ATS best practices check
  - With JD: keyword match + gap analysis
       |
       v
OpenAI GPT-4o-mini returns structured JSON
  { score: 82, breakdown: { formatting: 95, keywords: 70, ... }, suggestions: [...] }
       |
       v
FastAPI validates/normalizes response, returns to frontend
```

---

## Detailed Architecture for Each Subsystem

### 1. Template System (HIGH confidence)

**Approach: Python class hierarchy using ReportLab Platypus**

Each template is a Python class that inherits from a `BaseTemplate` and defines how to render resume data into ReportLab flowables. This is NOT HTML-to-PDF conversion. Templates are programmatic, using Platypus's `SimpleDocTemplate`, `PageTemplate`, `Frame`, `Paragraph`, `Table`, and `Spacer` objects.

**Why this approach:**
- ReportLab Platypus is designed for exactly this pattern (separation of content and layout via PageTemplates)
- Full control over typography, spacing, and page breaks -- critical for CVs
- No headless browser dependency (unlike Puppeteer/Playwright approaches)
- Template definitions are pure Python, easy to version and test
- Platypus handles pagination automatically

**Structure:**

```python
# templates/base.py
class BaseTemplate:
    """Base class all templates inherit from."""

    def __init__(self, resume_data: dict, options: TemplateOptions):
        self.data = resume_data
        self.options = options  # font, spacing, accent_color, margins
        self.styles = self._build_styles()

    def _build_styles(self) -> dict:
        """Build ParagraphStyle objects based on template options."""
        ...

    def render_section(self, section_key: str, section_data: dict) -> list:
        """Render a section into a list of ReportLab flowables."""
        ...

    def render(self) -> bytes:
        """Render full resume to PDF bytes."""
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, ...)
        story = []
        for section in self.data["section_order"]:
            if section in self.data["sections"]:
                story.extend(self.render_section(section, self.data["sections"][section]))
        doc.build(story)
        return buffer.getvalue()

# templates/corporate.py
class CorporateTemplate(BaseTemplate):
    """Clean, traditional single-column layout."""

    def _build_styles(self):
        # Override with corporate-specific fonts, spacing
        ...

    def render_section(self, section_key, section_data):
        # Corporate-specific section rendering
        ...

# templates/technical.py
class TechnicalTemplate(BaseTemplate):
    """Skills-forward layout for engineers."""
    ...
```

**Template registry:**

```python
TEMPLATE_REGISTRY = {
    "corporate-1": CorporateTemplate,
    "corporate-2": CorporateCleanTemplate,
    "technical-1": TechnicalTemplate,
    "creative-1": CreativeTemplate,
    "executive-1": ExecutiveTemplate,
    # ... 8+ templates
}
```

**Key constraints (ATS compliance):**
- No two-column layouts, no graphics/icons, no tables for layout (only for data)
- ATS-safe fonts only (Calibri, Arial, Garamond, Cambria, Georgia, Helvetica)
- Fonts must be embedded in the PDF (ReportLab supports TTF embedding)
- Section headings use standard ATS-recognized names (Experience, Education, Skills)

**Sources:**
- [ReportLab Platypus docs - Chapter 5](https://docs.reportlab.com/reportlab/userguide/ch5_platypus/) (HIGH confidence)
- [ReportLab v4.4.9 on PyPI](https://pypi.org/project/reportlab/) (HIGH confidence)
- [sunnybedi990/resume-builder GitHub](https://github.com/sunnybedi990/resume-builder) -- reference implementation (MEDIUM confidence)

---

### 2. Split-Screen Preview (MEDIUM-HIGH confidence)

**Approach: HTML approximation (live) + exact PDF on demand**

The preview panel shows an HTML/CSS rendering of the resume that visually approximates the PDF output. This updates instantly as the user types. For pixel-perfect accuracy, a "Preview as PDF" button triggers server-side ReportLab generation and displays the result in an iframe or PDF viewer.

**Why NOT use the same renderer for both:**
- ReportLab is Python-only, cannot run in the browser
- Headless browser PDF generation (Puppeteer) is too slow for live preview
- HTML preview gives instant feedback during editing
- Exact PDF is only needed on demand (export or preview click)

**Architecture:**

```
+---------------------------+     +---------------------------+
|   Editor Panel (Left)     |     |   Preview Panel (Right)   |
|                           |     |                           |
|   Form inputs             |     |   <ResumePreview          |
|   Section editors         |     |     data={resumeData}     |
|   Markdown input          |     |     template="corporate"  |
|   AI action buttons       |     |   />                      |
|                           |     |                           |
|   resumeData (state) -----+---->|   HTML/CSS approximation  |
|                           |     |   updates on every change |
|                           |     |                           |
|                           |     |   [Preview as PDF] button |
|                           |     |      |                    |
|                           |     |      v                    |
|                           |     |   Calls FastAPI endpoint  |
|                           |     |   Shows PDF in viewer     |
+---------------------------+     +---------------------------+
```

**HTML preview component strategy:**

```typescript
// components/ResumePreview.tsx
// Each template has an HTML counterpart that mirrors the PDF layout
// Uses TailwindCSS classes that approximate ReportLab styles

interface ResumePreviewProps {
  data: ResumeData;
  templateId: string;
  scale?: number; // Scale down to fit preview panel
}

// Template-specific preview components
const PREVIEW_TEMPLATES: Record<string, React.FC<PreviewProps>> = {
  "corporate-1": CorporatePreview,
  "technical-1": TechnicalPreview,
  // ...
};
```

**Performance consideration:** The preview re-renders on every state change. Use `React.memo` and granular state updates to prevent the entire preview from re-rendering when a single field changes. Debounce markdown rendering (not the raw text display).

**Known gap:** HTML preview will never be pixel-perfect compared to the PDF. Differences in font metrics, line breaking, and spacing are inevitable. This is acceptable because:
1. Users care about content accuracy in live preview, not pixel perfection
2. The "Preview as PDF" button gives exact output when needed
3. This is the same pattern used by production resume builders (NestCV, AdaptIt, Reactive Resume)

**Sources:**
- [NestCV](https://nestcv.com/) -- production CV builder with live preview (MEDIUM confidence)
- [Reactive Resume](https://rxresu.me/) -- open source, uses separate artboard for preview (HIGH confidence)
- [DEV Community: CV Builder with React 19](https://dev.to/ahmadfarazcrypto/building-a-modern-cv-builder-with-react-19-typescript-and-firebase-a-complete-guide-ldk) (MEDIUM confidence)

---

### 3. Autosave System (HIGH confidence)

**Approach: Debounced saves with local storage backup and optimistic updates**

The autosave system is a critical UX requirement. Users must never lose work. The architecture uses three layers of protection:

**Layer 1: Local Storage (immediate)**
Every state change writes to `localStorage` as a backup. This survives browser crashes, tab closes, and network outages.

**Layer 2: Debounced API Save (500ms)**
After 500ms of no changes, the frontend sends the current resume state to the backend. This balances responsiveness with server load.

**Layer 3: Server Persistence (PostgreSQL)**
The backend writes to PostgreSQL. This is the source of truth. On page load, the frontend compares `localStorage` timestamp with server `updated_at` and uses whichever is newer.

**Implementation pattern:**

```typescript
// hooks/useAutosave.ts
function useAutosave(resumeId: string, data: ResumeData) {
  const debouncedSave = useDebouncedCallback(
    async (data: ResumeData) => {
      try {
        await api.patch(`/resumes/${resumeId}/autosave`, { data });
        // Update last saved timestamp in UI
      } catch (error) {
        // Silent fail -- local storage has the backup
        // Show subtle "save failed" indicator
      }
    },
    500 // 500ms debounce
  );

  useEffect(() => {
    // Save to localStorage immediately (sync, fast)
    localStorage.setItem(`resume_${resumeId}`, JSON.stringify({
      data,
      timestamp: Date.now()
    }));

    // Trigger debounced API save
    debouncedSave(data);
  }, [data]);

  // On unmount: flush pending save
  useEffect(() => {
    return () => debouncedSave.flush();
  }, []);
}
```

**Backend autosave endpoint:**

```python
@router.patch("/resumes/{resume_id}/autosave")
async def autosave_resume(
    resume_id: int,
    payload: AutosavePayload,
    current_user: User = Depends(get_current_user)
):
    # Partial JSONB update -- do NOT rewrite entire document
    await db.execute(
        update(resumes)
        .where(resumes.c.id == resume_id, resumes.c.user_id == current_user.id)
        .values(
            data=func.jsonb_set(resumes.c.data, payload.path, payload.value),
            updated_at=func.now()
        )
    )
    return {"saved": True, "updated_at": datetime.utcnow()}
```

**Race condition prevention:**
- Use `updated_at` timestamps for conflict detection
- Frontend sends `last_known_updated_at` with each save
- Backend rejects saves where `last_known_updated_at < current updated_at` (another session saved)
- For V1 (single session per user), this is defensive -- the real risk is browser tabs

**Sources:**
- [React Query Autosave: Race Conditions](https://www.pz.com.au/avoiding-race-conditions-and-data-loss-when-autosaving-in-react-query) (MEDIUM confidence)
- [Autosave with React Hooks - Synthace](https://www.synthace.com/blog/autosave-with-react-hooks) (MEDIUM confidence)
- [Debounce patterns](https://kannanravi.medium.com/implementing-efficient-autosave-with-javascript-debounce-techniques-463704595a7a) (MEDIUM confidence)

---

### 4. AI Integration Architecture (MEDIUM-HIGH confidence)

**Approach: FastAPI as AI proxy with tiered caching**

All AI calls route through FastAPI. The frontend never touches OpenAI directly. This provides: cost control (rate limiting), caching, prompt engineering control, and the ability to swap models without frontend changes.

**Service structure:**

```python
# services/ai_service.py
class AIService:
    def __init__(self, openai_client, cache):
        self.client = openai_client
        self.cache = cache

    async def improve_bullet(self, text: str, context: str, tone: str) -> list[str]:
        # Check cache for generic improvements
        cache_key = self._cache_key("bullet", text, tone)
        if cached := await self.cache.get(cache_key):
            return cached

        prompt = self._build_bullet_prompt(text, context, tone)
        response = await self.client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "system", "content": BULLET_SYSTEM_PROMPT},
                      {"role": "user", "content": prompt}],
            temperature=0.7
        )

        suggestions = self._parse_suggestions(response)

        # Cache generic improvements (no JD context)
        if not context:
            await self.cache.set(cache_key, suggestions, ttl=86400)  # 24h

        return suggestions

    async def score_ats(self, resume_data: dict, job_description: str = None) -> ATSScore:
        # ATS scoring -- always fresh when JD provided
        # Cache generic scores for 1 hour
        ...

    async def tailor_to_job(self, resume_data: dict, job_description: str) -> TailoringResult:
        # Always fresh -- JD-specific
        ...
```

**Caching strategy (tiered):**

| AI Feature | Cacheable? | TTL | Cache Key |
|-----------|-----------|-----|-----------|
| Bullet improvement (no JD) | YES | 24 hours | hash(text + tone) |
| Bullet improvement (with JD) | NO | -- | -- |
| ATS score (no JD) | YES | 1 hour | hash(resume_data) |
| ATS score (with JD) | NO | -- | -- |
| Job tailoring | NO | -- | -- |
| Quality checks (cliches, weak language) | YES | 24 hours | hash(text) |
| Tone adjustment | YES | 12 hours | hash(text + tone) |

**Cache implementation for V1:**
Start with **in-memory dictionary with TTL** (using `cachetools.TTLCache`). This is simple, requires no external service, and is sufficient for a single FastAPI instance on Railway. Move to Redis only if you need shared cache across multiple workers or instances.

**Rate limiting:**
```python
from slowapi import Limiter
limiter = Limiter(key_func=get_remote_address)

@router.post("/ai/improve-bullet")
@limiter.limit("20/minute")  # Per user
async def improve_bullet(...):
    ...
```

**Cost estimation:** GPT-4o-mini at ~$0.15/1M input tokens, ~$0.60/1M output tokens. A typical bullet improvement (500 input tokens, 300 output tokens) costs ~$0.000255 per call. At 100 daily active users making 20 AI calls each, monthly cost is approximately $15-45 without caching, reduced to ~$5-15 with caching.

**Sources:**
- [FastAPI + OpenAI Integration Guide](https://blog.sparrow.so/harnessing-fastapi-openai-full-stack-development/) (MEDIUM confidence)
- [FastAPI Caching Strategies](https://pysquad.com/blogs/beyond-basic-caching-advanced-strategies-with-fast) (MEDIUM confidence)
- [FastAPI + Redis Caching](https://www.kdnuggets.com/accelerate-machine-learning-model-serving-with-fastapi-and-redis-caching) (MEDIUM confidence)

---

### 5. PostgreSQL Data Model (MEDIUM-HIGH confidence)

**Approach: Hybrid relational + JSONB**

Use relational columns for fixed, queryable fields (user info, resume metadata, timestamps). Use JSONB for the flexible, nested resume content (sections and their entries). This is the same pattern used by Reactive Resume (1.3M+ resumes in production).

**Schema:**

```sql
-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Onboarding profiles
CREATE TABLE onboarding_profiles (
    id SERIAL PRIMARY KEY,
    user_id INT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    career_stage VARCHAR(50),     -- entry, mid, senior, executive
    industry VARCHAR(100),
    region VARCHAR(50),           -- US, EU, UK, APAC
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Resumes (core table -- JSONB for flexible content)
CREATE TABLE resumes (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL DEFAULT 'Untitled CV',
    target_role VARCHAR(255),           -- Label for multi-CV management
    template_id VARCHAR(50) NOT NULL DEFAULT 'corporate-1',

    -- Template customization
    template_options JSONB DEFAULT '{}',
    -- { "font": "Calibri", "accent_color": "#2563EB",
    --   "spacing": "normal", "margins": "standard" }

    -- Section order and visibility
    section_order TEXT[] DEFAULT ARRAY[
        'personal_details', 'summary', 'experience',
        'education', 'skills', 'certifications', 'projects'
    ],
    hidden_sections TEXT[] DEFAULT '{}',

    -- The actual resume content (JSONB)
    data JSONB NOT NULL DEFAULT '{}',
    -- Structure documented below

    -- Metadata
    is_duplicate_of INT REFERENCES resumes(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- GIN index for JSONB queries
CREATE INDEX idx_resumes_data ON resumes USING GIN (data jsonb_path_ops);
CREATE INDEX idx_resumes_user_id ON resumes (user_id);

-- AI cache table
CREATE TABLE ai_cache (
    id SERIAL PRIMARY KEY,
    cache_key VARCHAR(64) UNIQUE NOT NULL,  -- MD5 hash
    feature VARCHAR(50) NOT NULL,            -- bullet_improve, ats_score, etc.
    request_hash VARCHAR(64) NOT NULL,
    response JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_ai_cache_key ON ai_cache (cache_key);
CREATE INDEX idx_ai_cache_expires ON ai_cache (expires_at);
```

**Resume data JSONB structure:**

```json
{
  "personal_details": {
    "full_name": "Jane Smith",
    "email": "jane@example.com",
    "phone": "+1-555-0123",
    "location": "New York, NY",
    "linkedin": "linkedin.com/in/janesmith",
    "website": "janesmith.dev"
  },
  "summary": "Experienced software engineer with 8 years...",
  "experience": [
    {
      "id": "exp-uuid-1",
      "company": "Acme Corp",
      "role": "Senior Engineer",
      "location": "New York, NY",
      "start_date": "2020-01",
      "end_date": null,
      "current": true,
      "bullets": [
        "Led team of 5 engineers to deliver **microservices platform**",
        "Reduced deployment time by **60%** through CI/CD improvements"
      ]
    }
  ],
  "education": [
    {
      "id": "edu-uuid-1",
      "institution": "MIT",
      "degree": "BS Computer Science",
      "location": "Cambridge, MA",
      "start_date": "2012-09",
      "end_date": "2016-06",
      "gpa": "3.8/4.0",
      "details": []
    }
  ],
  "skills": {
    "categories": [
      {
        "name": "Programming Languages",
        "items": ["Python", "TypeScript", "Go"]
      },
      {
        "name": "Frameworks",
        "items": ["React", "FastAPI", "Django"]
      }
    ]
  },
  "certifications": [
    {
      "id": "cert-uuid-1",
      "name": "AWS Solutions Architect",
      "issuer": "Amazon Web Services",
      "date": "2023-03",
      "credential_id": "ABC123"
    }
  ],
  "projects": [
    {
      "id": "proj-uuid-1",
      "name": "OpenSource Tool",
      "description": "Built a CLI tool for...",
      "url": "github.com/jane/tool",
      "technologies": ["Python", "Click"]
    }
  ],
  "custom_sections": [
    {
      "id": "custom-uuid-1",
      "title": "Volunteer Work",
      "items": [
        {
          "id": "vol-uuid-1",
          "title": "Code Mentor",
          "organization": "Code.org",
          "description": "Mentored 20+ students..."
        }
      ]
    }
  ]
}
```

**Why JSONB for resume data instead of fully normalized tables:**
1. Resume sections vary in structure (experience has dates, skills have categories, custom sections are freeform)
2. Autosave sends the entire data blob or partial paths -- JSONB handles both efficiently
3. No JOINs needed to load a resume -- single row, single query
4. Resume data is always loaded/saved as a unit, never queried across resumes ("find all resumes where skills contain Python" is not a V1 feature)
5. This is the proven pattern: Reactive Resume stores 1.3M+ resumes this way

**Why NOT fully JSONB (no relational columns at all):**
1. `user_id`, `template_id`, `section_order` are queried frequently -- relational columns are faster
2. `updated_at` is critical for autosave conflict detection -- relational column with DB triggers
3. `title` and `target_role` are shown in the multi-CV list view -- no need to parse JSON

**Sources:**
- [PostgreSQL JSONB for Flexible Data Modeling](https://medium.com/@richardhightower/jsonb-postgresqls-secret-weapon-for-flexible-data-modeling-cf2f5087168f) (MEDIUM confidence)
- [AWS: PostgreSQL as a JSON Database](https://aws.amazon.com/blogs/database/postgresql-as-a-json-database-advanced-patterns-and-best-practices/) (HIGH confidence)
- [Reactive Resume architecture](https://github.com/AmruthPillai/Reactive-Resume) (HIGH confidence -- 1.3M resumes in production)
- [Replacing EAV with JSONB](https://coussej.github.io/2016/01/14/Replacing-EAV-with-JSONB-in-PostgreSQL/) (MEDIUM confidence)

---

### 6. PDF and DOCX Generation Pipelines (HIGH confidence)

**PDF Pipeline: ReportLab Platypus (programmatic)**

Already detailed in Section 1 (Template System). The pipeline is:

```
Resume data (JSONB) --> Template class (Python) --> Platypus flowables --> PDF bytes --> HTTP response
```

**Key ReportLab specifics:**
- Use `SimpleDocTemplate` with custom `PageTemplate` for first page vs subsequent pages
- Coordinates are bottom-left origin, units are points (1 point = 1/72 inch)
- Embed TTF fonts for consistent rendering: `pdfmetrics.registerFont(TTFont('Calibri', 'calibri.ttf'))`
- Use `Paragraph` for formatted text (supports basic HTML-like markup: `<b>`, `<i>`, `<br/>`)
- Markdown bullets render as ReportLab `Paragraph` objects with bullet styles
- A4 pagesize by default, Letter for US users (detect from onboarding region)

**DOCX Pipeline: python-docx-template (Jinja2 templating)**

Use `python-docx-template` (docxtpl) rather than raw `python-docx`. This lets you design DOCX templates in Word with Jinja2 tags, then render them with resume data. This produces more polished output than programmatic document building.

```
Resume data --> Jinja2 context dict --> docxtpl renders .docx template --> DOCX bytes --> HTTP response
```

**Why docxtpl over raw python-docx:**
- Templates are designed in Microsoft Word -- designers/non-developers can create them
- Jinja2 tags (`{{ name }}`, `{% for exp in experience %}`) are intuitive
- Automatic layout: Word handles pagination, unlike programmatic approaches
- Supports subdocuments for complex sections
- Better output quality -- Word-designed documents look more professional

**Template file strategy:**
- Store 8+ `.docx` template files in `backend/templates/docx/`
- Each template corresponds to a `template_id` (same as PDF templates)
- Templates contain Jinja2 tags for all resume fields
- Render with `DocxTemplate(template_path).render(context)` then save to BytesIO

```python
# services/docx_service.py
from docxtpl import DocxTemplate
from io import BytesIO

def generate_docx(resume_data: dict, template_id: str) -> bytes:
    template_path = f"templates/docx/{template_id}.docx"
    doc = DocxTemplate(template_path)

    context = {
        "name": resume_data["personal_details"]["full_name"],
        "email": resume_data["personal_details"]["email"],
        "experience": resume_data.get("experience", []),
        "education": resume_data.get("education", []),
        "skills": resume_data.get("skills", {}),
        # ... all sections
    }

    doc.render(context)

    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()
```

**Important: PDF and DOCX will not be pixel-identical.** This is expected and acceptable. The PDF is the "official" format; DOCX is for editability. Both must be ATS-compatible, but layout differences between formats are normal in the industry.

**Sources:**
- [python-docx-template docs](https://docxtpl.readthedocs.io/) (HIGH confidence)
- [Automating Word Documents with FastAPI + docxtpl](https://dev.to/huseinkntrc/automating-word-document-creation-with-python-and-fastapi-using-python-docx-template-41l) (MEDIUM confidence)
- [sunnybedi990/resume-builder](https://github.com/sunnybedi990/resume-builder) -- uses both ReportLab and python-docx (MEDIUM confidence)

---

### 7. ATS Scoring System (MEDIUM confidence)

**Approach: AI-powered scoring via OpenAI with structured JSON output**

The ATS scoring system uses GPT-4o-mini to analyze resume data against ATS best practices (and optionally against a specific job description). This is more flexible than a rules engine and can adapt to changing ATS practices.

**Scoring architecture:**

```python
# services/ats_service.py
class ATSScorer:
    SCORING_WEIGHTS = {
        "formatting": 0.20,      # ATS-safe format, fonts, structure
        "keywords": 0.30,        # Relevant keywords present
        "section_naming": 0.10,  # Standard section names
        "bullet_quality": 0.15,  # Action verbs, quantification
        "consistency": 0.10,     # Date formats, tense consistency
        "completeness": 0.15,    # All expected sections present
    }

    async def score(self, resume_data: dict, job_description: str = None,
                    region: str = "US") -> ATSScore:
        prompt = self._build_scoring_prompt(resume_data, job_description, region)

        response = await self.openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": ATS_SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.3  # Low temp for consistent scoring
        )

        return self._parse_score(response)
```

**Scoring output structure:**

```json
{
  "overall_score": 82,
  "breakdown": {
    "formatting": { "score": 95, "feedback": "Clean single-column layout" },
    "keywords": { "score": 70, "feedback": "Missing: 'cloud architecture', 'CI/CD'",
                  "matched": ["Python", "React"], "missing": ["cloud architecture"] },
    "section_naming": { "score": 90, "feedback": "Standard names used" },
    "bullet_quality": { "score": 75, "feedback": "3 bullets lack quantification" },
    "consistency": { "score": 85, "feedback": "Mix of past/present tense in current role" },
    "completeness": { "score": 80, "feedback": "No certifications section" }
  },
  "suggestions": [
    { "priority": "high", "section": "experience", "text": "Add metrics to bullet 2 in Acme Corp" },
    { "priority": "medium", "section": "skills", "text": "Add 'cloud architecture' keyword" }
  ],
  "regional_notes": []
}
```

**Regional rules (injected into prompt based on onboarding region):**

| Region | Rules |
|--------|-------|
| US | No photo, no age/DOB, no marital status. "Resume" not "CV" for most roles. |
| EU | Photo expected in most countries. Include nationality. "CV" preferred. Date format: DD/MM/YYYY. |
| UK | No photo (usually). "CV" preferred. Include nationality if non-UK. |

**Why AI-powered over rules engine:**
- Rules engines require constant maintenance as ATS systems evolve
- AI can handle nuance (e.g., "managed a team" is weaker than "led a team of 12 engineers")
- AI can analyze job descriptions semantically, not just keyword match
- GPT-4o-mini is cost-effective enough for this use case

**Limitation (flag for roadmap):** AI scoring can be inconsistent -- running the same resume twice may give slightly different scores. Mitigation: use low temperature (0.3), validate scores are within expected ranges, and consider averaging 2 calls for the final score in a future iteration.

**Sources:**
- [ats-resume-scorer PyPI package](https://pypi.org/project/ats-resume-scorer/) -- scoring weight patterns (MEDIUM confidence)
- [Understanding ATS Scoring Algorithms](https://scale.jobs/blog/understanding-ats-scoring-algorithms) (MEDIUM confidence)
- [AI Resume Optimizer GitHub](https://github.com/rahul-1028/AI_Resume_Optimizer) -- tech stack reference (LOW confidence)

---

### 8. EU Data Residency (MEDIUM confidence)

**Approach: Railway EU-West region for EU users, US-East for others**

Railway supports deployment to EU-West (Netherlands) on the Pro plan. For V1, the simplest approach to data residency is to deploy the entire stack (FastAPI + PostgreSQL) in the EU region and serve all users from there.

**Why NOT multi-region in V1:**
- Multi-region requires duplicate infrastructure (2x PostgreSQL, 2x FastAPI)
- User routing logic adds complexity
- Railway does not yet support concurrent multi-region deployment for a single service
- GDPR does not strictly require EU hosting -- it requires lawful data transfer mechanisms
- The latency difference (EU server for US users) is ~100-150ms, acceptable for a document builder

**V1 recommendation: Single EU deployment**

Deploy everything to Railway EU-West (Netherlands):
- All user data stored in EU
- Compliant with GDPR data residency preferences
- US users experience slightly higher latency (~150ms) but this is acceptable for a non-real-time app
- Simplifies architecture enormously

**V2 consideration: Geo-routing**

If US latency becomes a problem or US users significantly outnumber EU users, add a second deployment:

```
                    +---> EU-West: FastAPI + PostgreSQL (EU users)
DNS/Load Balancer --+
                    +---> US-East: FastAPI + PostgreSQL (US users)
```

This requires:
- Geo-routing at DNS level (Cloudflare, Railway custom domains)
- Separate databases (no cross-region replication needed -- users belong to one region)
- User region determined at signup (from onboarding flow)
- Data never crosses regions

**Railway-specific notes:**
- EU-West region requires Railway Pro plan (~$20/month base)
- Railway provides a self-service DPA (Data Processing Agreement) at railway.com/legal/dpa
- Railway is SOC 2 Type II certified
- Railway uses Google Cloud infrastructure -- standard contractual clauses apply for EU data
- Volumes (persistent storage) follow the service region and can be migrated

**GDPR compliance checklist for V1:**
1. Deploy to EU-West region (Netherlands)
2. Sign Railway's DPA
3. Privacy policy disclosing data storage location
4. User consent for data processing at signup
5. Data export endpoint (GDPR right to portability)
6. Account deletion endpoint (GDPR right to erasure)

**Sources:**
- [Railway Deployment Regions docs](https://docs.railway.com/reference/deployment-regions) (HIGH confidence)
- [Railway Compliance docs](https://docs.railway.com/maturity/compliance) (HIGH confidence)
- [Railway DPA](https://railway.com/legal/dpa) (HIGH confidence)
- [Railway Secure Cloud Hosting blog](https://blog.railway.com/p/secure-cloud-hosting-for-compliance) (HIGH confidence)
- [Digital Samba: Does GDPR Require EU Hosting](https://www.digitalsamba.com/blog/does-gdpr-require-eu-data-hosting) (MEDIUM confidence)

---

## Frontend-Backend Communication Pattern

**Recommendation: Direct CORS configuration (not API proxy)**

For TheCVbuilder on Railway, both services get Railway-provided URLs. Use FastAPI's `CORSMiddleware` to allow the frontend origin. Do NOT use Next.js API route proxy -- it adds unnecessary latency and complexity for a same-platform deployment.

**Why direct CORS over proxy:**
- Both services are on Railway -- no API key hiding needed (backend is not third-party)
- Proxy adds an extra network hop (~50ms) on every request
- Autosave calls happen frequently -- extra latency matters
- CORS configuration is simpler to maintain than proxy routes
- FastAPI CORSMiddleware is mature and well-documented

```python
# main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://thecvbuilder.com",
        "https://thecvbuilder-frontend.railway.app",
        "http://localhost:3000",  # Development
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Exception: Use Next.js API routes ONLY for:**
- Server-side rendering of initial resume data (SSR on page load)
- Auth token refresh (can be done server-side for security)

**Sources:**
- [FastAPI CORS docs](https://fastapi.tiangolo.com/tutorial/cors/) (HIGH confidence)
- [Next.js proxy pattern article](https://blog.nextsaaspilot.com/nextjs-proxy-api-route/) (MEDIUM confidence)
- [Integrate FastAPI with Next.js](https://codevoweb.com/integrate-fastapi-framework-with-nextjs-and-deploy/) (MEDIUM confidence)

---

## Patterns to Follow

### Pattern 1: Service Layer Separation (FastAPI)

**What:** Separate route handlers from business logic. Routes handle HTTP concerns (validation, response formatting). Services handle business logic (AI calls, document generation, database operations).

**Why:** Testable, reusable, and keeps route handlers thin.

```
routes/
  resume_routes.py      # HTTP layer: validation, auth, response
  ai_routes.py
  export_routes.py
services/
  resume_service.py     # Business logic: CRUD, autosave
  ai_service.py         # AI proxy: OpenAI calls, caching
  pdf_service.py        # PDF generation: ReportLab
  docx_service.py       # DOCX generation: docxtpl
  ats_service.py        # ATS scoring
models/
  database.py           # SQLAlchemy models
  schemas.py            # Pydantic schemas (request/response)
templates/
  pdf/                  # Python template classes
  docx/                 # Word template files (.docx)
```

### Pattern 2: Single Resume Data Contract

**What:** Define the resume JSONB structure as a Pydantic model shared between frontend (via OpenAPI-generated types) and backend.

**Why:** Prevents frontend/backend drift. One schema, two languages.

```python
# models/resume_schema.py
class PersonalDetails(BaseModel):
    full_name: str
    email: str
    phone: Optional[str]
    location: Optional[str]
    linkedin: Optional[str]
    website: Optional[str]

class ExperienceEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    company: str
    role: str
    location: Optional[str]
    start_date: str
    end_date: Optional[str]
    current: bool = False
    bullets: list[str] = []

class ResumeData(BaseModel):
    personal_details: PersonalDetails
    summary: Optional[str]
    experience: list[ExperienceEntry] = []
    education: list[EducationEntry] = []
    skills: SkillsData = SkillsData()
    certifications: list[CertificationEntry] = []
    projects: list[ProjectEntry] = []
    custom_sections: list[CustomSection] = []
```

Generate TypeScript types from FastAPI's OpenAPI schema using `openapi-typescript` or `openapi-fetch`.

### Pattern 3: Optimistic UI with Server Reconciliation

**What:** UI updates immediately on user action. Server save happens asynchronously. On conflict or failure, reconcile.

**Why:** The editor must feel instant. Users should never wait for a save to complete before continuing to type.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: WYSIWYG Rich Text Editor for CV Content

**What:** Using a rich text editor (Draft.js, TipTap, Quill) for resume bullet points.
**Why bad:** WYSIWYG editors produce unpredictable HTML that is hard to render consistently in PDF. Bold/italic markup varies by editor. Pasting from external sources brings invisible formatting. The output is not portable.
**Instead:** Use markdown input for bullets. Markdown is predictable (`**bold**`, `*italic*`), renders cleanly in both HTML preview and ReportLab, and is easy to validate and transform.

### Anti-Pattern 2: Client-Side PDF Generation

**What:** Generating PDFs in the browser using jsPDF, html2canvas, or similar.
**Why bad:** Font availability varies by OS and browser. Layout depends on screen resolution and zoom level. No consistency between users. Large PDFs can crash mobile browsers. Cannot embed fonts reliably.
**Instead:** Server-side generation with ReportLab. Consistent output regardless of client. Full font embedding. Predictable layout.

### Anti-Pattern 3: Fully Normalized Resume Database Schema

**What:** Creating separate tables for experiences, education, skills, certifications, etc. with foreign keys to resumes.
**Why bad:** Loading a resume requires 6+ JOINs. Autosave requires multiple INSERT/UPDATE statements across tables. Schema migrations needed for every new section type. Over-engineering for data that is always loaded/saved as a unit.
**Instead:** Hybrid approach with JSONB for resume content (loaded/saved atomically) and relational columns for metadata (queried independently).

### Anti-Pattern 4: Shared Database Access from Frontend

**What:** Next.js API routes directly querying PostgreSQL (using Prisma or similar on the frontend).
**Why bad:** Splits business logic between two services. Two database connection pools. Auth validation in two places. Cannot rate-limit AI calls if frontend can bypass backend.
**Instead:** All database access through FastAPI. Single source of truth for business logic, auth, and rate limiting.

### Anti-Pattern 5: Real-Time WebSocket Preview

**What:** Using WebSockets to stream live PDF preview updates as the user types.
**Why bad:** PDF generation takes 500ms-2s per render. Streaming partial PDFs is not meaningful. Server load is enormous for live preview. Adds infrastructure complexity.
**Instead:** HTML approximation for live preview (instant, client-side). PDF on demand via button click (server-side, acceptable 2-5s latency).

---

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|-------------|-------------|-------------|
| **Database** | Single PostgreSQL on Railway | Connection pooling (PgBouncer), read replicas | Partition resumes table by user_id, dedicated DB |
| **PDF generation** | Sync in request handler | Background queue (Celery/RQ), async response | Dedicated PDF worker service, S3 caching |
| **AI calls** | Direct OpenAI calls | In-memory cache + rate limiting | Redis cache, request queue, model fallback |
| **Autosave** | Direct DB write per save | Batch writes, write coalescing | Event queue (Kafka/SQS), eventual consistency |
| **Static assets** | Railway CDN | Cloudflare CDN | Multi-region CDN, edge caching |
| **Auth** | JWT in memory | JWT + Redis session store | Auth service, token rotation |

**V1 target: 100-1,000 users.** None of the scaling patterns beyond the 100-user column are needed for V1. Build simple, optimize later.

---

## Suggested Build Order (Dependencies)

The following build order reflects technical dependencies -- what must exist before other components can be built on top of it.

```
Phase 1: Foundation
  1. PostgreSQL schema + migrations (everything depends on data)
  2. FastAPI project structure + auth (all endpoints need auth)
  3. Next.js project structure + routing (all UI needs a shell)
  4. Resume CRUD API (backend) + data model (Pydantic/TypeScript)

Phase 2: Core Editor
  5. Step-by-step builder UI (depends on: data model, routing)
  6. Autosave system (depends on: resume CRUD, data model)
  7. Local storage backup (depends on: data model)

Phase 3: Preview + Templates
  8. HTML preview component (depends on: data model, builder UI)
  9. Template system - PDF (depends on: data model, ReportLab setup)
  10. Template system - DOCX (depends on: data model, docxtpl setup)
  11. Split-screen layout (depends on: builder + preview components)

Phase 4: AI Features
  12. AI service + OpenAI proxy (depends on: FastAPI, auth)
  13. Bullet improvement UI (depends on: editor, AI service)
  14. ATS scoring (depends on: data model, AI service)
  15. AI caching (depends on: AI service working first)

Phase 5: Polish
  16. Onboarding flow (depends on: auth, onboarding_profiles table)
  17. Multi-CV management (depends on: resume CRUD, UI shell)
  18. Export flows (depends on: PDF + DOCX pipelines)
  19. Regional rules (depends on: onboarding, ATS scoring)
```

**Key dependency insight:** The data model (Pydantic ResumeData schema) is the single most critical artifact. It is consumed by: the editor UI, the preview component, the autosave system, the PDF template system, the DOCX template system, the AI service, and the ATS scorer. Get this right first.

---

## Sources Summary

| Source | Confidence | Used For |
|--------|-----------|----------|
| [ReportLab Platypus docs](https://docs.reportlab.com/reportlab/userguide/ch5_platypus/) | HIGH | Template system architecture |
| [ReportLab v4.4.9 PyPI](https://pypi.org/project/reportlab/) | HIGH | Version verification |
| [python-docx-template docs](https://docxtpl.readthedocs.io/) | HIGH | DOCX pipeline |
| [FastAPI CORS docs](https://fastapi.tiangolo.com/tutorial/cors/) | HIGH | Frontend-backend communication |
| [Railway Deployment Regions](https://docs.railway.com/reference/deployment-regions) | HIGH | EU data residency |
| [Railway Compliance docs](https://docs.railway.com/maturity/compliance) | HIGH | GDPR compliance |
| [Railway DPA](https://railway.com/legal/dpa) | HIGH | Data processing agreement |
| [Reactive Resume GitHub](https://github.com/AmruthPillai/Reactive-Resume) | HIGH | Data model patterns (1.3M resumes in production) |
| [AWS: PostgreSQL as JSON DB](https://aws.amazon.com/blogs/database/postgresql-as-a-json-database-advanced-patterns-and-best-practices/) | HIGH | JSONB design patterns |
| [Vinta Software Next.js FastAPI Template](https://github.com/vintasoftware/nextjs-fastapi-template) | MEDIUM | Full-stack architecture |
| [FastAPI + OpenAI Integration Guide](https://blog.sparrow.so/harnessing-fastapi-openai-full-stack-development/) | MEDIUM | AI proxy patterns |
| [FastAPI Caching Strategies](https://pysquad.com/blogs/beyond-basic-caching-advanced-strategies-with-fast) | MEDIUM | Cache architecture |
| [Autosave with React Hooks](https://www.synthace.com/blog/autosave-with-react-hooks) | MEDIUM | Autosave patterns |
| [ATS Resume Scorer](https://pypi.org/project/ats-resume-scorer/) | MEDIUM | Scoring weight patterns |
| [FastAPI + docxtpl DEV article](https://dev.to/huseinkntrc/automating-word-document-creation-with-python-and-fastapi-using-python-docx-template-41l) | MEDIUM | DOCX + FastAPI integration |
| [PostgreSQL JSONB Flexible Modeling](https://medium.com/@richardhightower/jsonb-postgresqls-secret-weapon-for-flexible-data-modeling-cf2f5087168f) | MEDIUM | Schema design rationale |
