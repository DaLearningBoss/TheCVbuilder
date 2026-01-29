# Domain Pitfalls

**Domain:** CV/Resume Builder Web Application
**Project:** TheCVbuilder (Next.js + FastAPI + PostgreSQL)
**Researched:** 2026-01-29
**Overall Confidence:** MEDIUM-HIGH (most findings verified across multiple sources and official docs)

---

## Critical Pitfalls

Mistakes that cause rewrites, data loss, or fundamental product failures.

---

### Pitfall 1: PDF Font Rendering Breaks Across Platforms

**What goes wrong:** PDFs generated with ReportLab render beautifully on the developer's machine but show black boxes, missing diacritics, or fallback fonts (Courier) on the user's Windows/Mac/Linux system. CVs with accented names (e.g., "Dubois" vs "Dubo&#239;s") or non-Latin characters are corrupted.

**Why it happens:** ReportLab's 14 standard PDF fonts (Helvetica, Times-Roman, Courier, etc.) are not embedded in the PDF. They rely on the viewer's system fonts. If the system lacks a matching font, substitution occurs silently. Worse, ReportLab falls back to Courier if bold/italic variants are not explicitly registered for a font family.

**Consequences:** Users download CVs that look broken to recruiters. Non-English speakers (a large portion of EU users) are disproportionately affected. Reputation-destroying for a CV product.

**Prevention:**
- Always embed TrueType fonts using `pdfmetrics.registerFont()` and `registerFontFamily()` with all four variants (regular, bold, italic, boldItalic).
- Use font subsetting (ReportLab does this automatically for TTFonts) to keep file sizes manageable.
- Bundle font files with the application and use absolute paths to avoid `TTFError` on deployment.
- Restrict templates to a curated set of ATS-safe fonts: Inter, Roboto, Source Sans Pro, Liberation Sans (metric-compatible with Arial/Helvetica).
- Test PDF output on Windows, macOS, and Linux with multiple viewers (Adobe Reader, Chrome built-in, Preview.app).

**Detection:** PDFs look fine in Preview.app but broken in Adobe Reader on Windows. Any report of "weird characters" or "wrong font" in exported CVs.

**Phase:** Must be solved in Phase 1 (Foundation) when PDF generation is first implemented. Retrofitting font embedding later is painful.

**Confidence:** HIGH -- verified via ReportLab official docs (v4.4.9, Jan 2026) and multiple developer reports.

---

### Pitfall 2: ATS Systems Silently Reject Well-Designed CVs

**What goes wrong:** The CV looks beautiful as a PDF or DOCX but gets a 0% parse rate in Applicant Tracking Systems. The user never gets called for interviews and blames the product.

**Why it happens:** ATS parsers (Taleo, Workday, Lever, Greenhouse, iCIMS) convert documents to plain text using OCR-like extraction. They fail on:
- Two-column layouts (content read out of order or skipped entirely)
- Tables (skills in tables get missed -- documented Lever bug)
- Text boxes and shapes (content inside is invisible to parsers)
- Headers/footers (25% of ATS systems cannot parse header content)
- Non-standard section headings ("Professional Journey" instead of "Work Experience")
- Graphics, icons, skill bars, progress charts (completely invisible)
- Unusual fonts that confuse OCR

**Consequences:** The core value proposition ("ATS-optimized CVs") is undermined. Users lose job opportunities. Over 98% of Fortune 500 companies use ATS, and 75% of resumes are rejected before human review (Jobscan study).

**Prevention:**
- Enforce single-column layouts in ALL templates. No exceptions. The project spec already says "no two-column layouts, no graphics/icons, no tables" -- enforce this as a hard architectural constraint, not a guideline.
- Use only standard section headings: "Work Experience", "Education", "Skills", "Certifications", "Projects", "Summary/Profile". Map all variations to these canonical names.
- Put contact information in the document body, never in headers/footers.
- Bold section headings in DOCX output (ATS engines use bold as field delimiters).
- Use standard ATS-safe fonts: Arial, Calibri, Helvetica, Times New Roman, Verdana.
- Test exports against actual ATS systems. Consider building an internal ATS parse test using a tool like pyresparser or similar to validate output.

**Detection:** Users reporting low ATS scores despite good content. Any template that uses columns, tables, or text boxes.

**Phase:** Phase 1 (Foundation). Every template must be ATS-compliant from day one. This is not a feature to add later.

**Confidence:** HIGH -- verified across multiple ATS formatting guides (Jobscan, Careerflow, Mployee, ResumeAdapter) and ATS vendor documentation.

---

### Pitfall 3: DOCX Output Triggers "Corrupted File" Warnings in Microsoft Word

**What goes wrong:** Users download their CV as DOCX, open it in Microsoft Word, and see a warning: "Word found unreadable content. Do you want to recover?" The file works after clicking "Yes" but the experience destroys user trust in the product.

**Why it happens:** python-docx packages the DOCX XML structure in a way that Microsoft Office detects as non-standard. This is a known, documented issue (GitHub issue #446). The file opens fine in Google Docs and LibreOffice but triggers the warning in the #1 target application: Microsoft Word.

**Consequences:** Users think the file is broken. They may not trust the product to produce job application documents. Some users may not know to click "recover" and will give up.

**Prevention:**
- Use a custom DOCX template file (not the python-docx default template) as the base document. Create this template in Microsoft Word itself, save it, then use it as the starting document in python-docx. This ensures the XML packaging matches Word's expectations.
- The default python-docx template uses Cambria instead of Calibri -- fix this by using your own template with Calibri (the Word default since 2007).
- Test every DOCX output variant in Microsoft Word (not just LibreOffice/Google Docs) before shipping.
- Validate the generated DOCX XML structure against the OOXML standard.

**Detection:** Any user report of "corrupted file" or "unreadable content" warning. Test with Word 2016, 2019, 2021, and 365.

**Phase:** Phase 1 (Foundation) when DOCX export is implemented.

**Confidence:** HIGH -- documented in python-docx GitHub issues (#446, #936, #1292) and multiple developer reports.

---

### Pitfall 4: AI-Generated CV Content Gets Flagged as AI-Written

**What goes wrong:** AI-rewritten bullet points use recognizable GPT patterns: "spearheaded cross-functional initiatives", "leveraged synergies", "drove strategic alignment". Recruiters and AI detection tools (GPTZero) flag the CV as AI-generated. The candidate is silently rejected.

**Why it happens:** GPT models default to business-speak patterns that are now well-known to recruiters. Without careful prompt engineering, every AI-rewritten bullet sounds identical. Companies are increasingly running AI detection on applications.

**Consequences:** The AI feature -- meant to help users -- actively harms their job prospects. Users may not even know why they are being rejected.

**Prevention:**
- Design prompts that produce varied, specific output. Instruct the model to: preserve the user's voice, use concrete numbers/metrics, avoid corporate jargon, and vary sentence structure.
- Never auto-apply AI suggestions. Always show 2-3 options and let the user choose (the project spec already requires this -- enforce it strictly).
- Add a "naturalness check" to the AI pipeline: after generating rewrites, score them for AI-detectability and filter/regenerate overly generic ones.
- Include specific anti-patterns in the system prompt: "Do NOT use: spearheaded, leveraged, synergized, orchestrated, pioneered, drove impactful results."
- Encourage users to edit AI suggestions rather than accepting them verbatim. The UI should make editing easy (inline editing, not just accept/reject).
- Keep the original bullet visible next to AI suggestions so users can blend the original voice with the improvement.

**Detection:** All AI suggestions sound the same across different users. Users report getting fewer callbacks after using AI features.

**Phase:** Phase 2 or 3 (AI Integration). Prompt engineering quality is the single most important factor in the AI feature's success. Budget significant time for prompt iteration and testing.

**Confidence:** MEDIUM-HIGH -- verified across multiple sources (AI resume builder reviews, recruiter feedback articles, AI detection tool documentation).

---

### Pitfall 5: Sending EU User CV Data to OpenAI Violates GDPR

**What goes wrong:** EU users' personal data (name, address, employment history, education) is sent to OpenAI's API for AI features. OpenAI processes inference requests in the US, even when EU data residency is enabled. This constitutes a cross-border transfer of personal data without adequate safeguards.

**Why it happens:** OpenAI introduced EU data residency in February 2025 (via `eu.api.openai.com`), but this only covers **data at rest** -- not inference processing. As of January 2026, inference residency remains limited to the United States. CV data sent for AI rewriting, ATS scoring, or quality checks is processed in the US regardless of the data residency setting.

**Consequences:** Potential GDPR violation with fines up to 20 million EUR or 4% of global annual revenue. Regulatory action from EU data protection authorities. Loss of user trust.

**Prevention:**
- Sign OpenAI's Data Processing Addendum (DPA) for API usage. Ensure the contract is with OpenAI Ireland Ltd. for EEA customers.
- Implement Standard Contractual Clauses (SCCs) as a backup legal mechanism for cross-border transfers (recommended even though the EU-US Data Privacy Framework was upheld in September 2025).
- Conduct a Data Protection Impact Assessment (DPIA) before launching AI features.
- Apply data minimization: strip unnecessary personal identifiers before sending to OpenAI. For bullet point rewriting, send only the bullet text and context (job title, industry) -- do NOT send the user's name, address, phone number, or other PII.
- Update the privacy policy to explicitly describe how AI features process user data, including the cross-border transfer.
- Consider Azure OpenAI as an alternative: Azure offers geographic control with EU-only deployment options where all input/output and processing stays within the EU.
- Implement user consent for AI features specifically (separate from general terms of service).

**Detection:** Any AI API call that includes user PII beyond what's needed for the specific AI task. No signed DPA with OpenAI. Missing DPIA documentation.

**Phase:** Phase 1 (Foundation) for legal/consent infrastructure. Phase 2-3 (AI Integration) for data minimization in AI pipelines.

**Confidence:** HIGH -- verified via OpenAI's official data residency documentation, OpenAI DPA, GDPR compliance guides, and the September 2025 EU court ruling on the EU-US Data Privacy Framework.

---

### Pitfall 6: CV Data Model Too Rigid for Real-World Career Histories

**What goes wrong:** The database schema cannot accommodate real-world career patterns: multiple roles at the same company, overlapping freelance engagements, employment gaps, career changes, non-traditional education, or international CV conventions (photo expected in EU, forbidden in US).

**Why it happens:** Developers model the "happy path" (linear career progression with one role per company) and discover edge cases after launch. The JSON Resume standard schema provides a good starting point but has known rigidity issues around date formats and non-standard sections.

**Consequences:** Users cannot accurately represent their work history. Career changers and freelancers (two key target audiences) abandon the product. Fixing the data model after launch requires a migration that touches every existing CV.

**Prevention:**
- Study the JSON Resume schema (jsonresume.org) and Schema Resume (schema-resume.org) as reference architectures, but do not blindly copy them.
- Support flexible date precision: year-only ("2019"), year-month ("2019-03"), or full date ("2019-03-15"). Use ISO 8601 format.
- Allow multiple roles per company entry (nested positions within a single employer record).
- Support concurrent/overlapping date ranges for freelancers.
- Make sections fully dynamic: allow custom section names, reordering, and hiding. Do not hardcode the section list.
- Include region-specific fields as optional: photo (EU), date of birth (some EU countries), nationality, marital status. These should be opt-in and region-guided.
- Store bullet points as ordered arrays (not plain text blobs) to support per-bullet AI operations.
- Use a `highlights` array pattern (from JSON Resume) for achievements within each role.
- Plan for schema migrations from day one. Use a migration tool (Alembic for SQLAlchemy/FastAPI) and version the schema.

**Detection:** Users filing bug reports about inability to add multiple roles at one company, or overlapping dates causing validation errors. Templates rendering incorrectly when optional sections are hidden.

**Phase:** Phase 1 (Foundation). The data model is the hardest thing to change later. Get it right (or at least extensible) from the start.

**Confidence:** MEDIUM-HIGH -- based on JSON Resume schema documentation, Schema Resume docs, and real-world career history edge cases documented across multiple resume builder reviews.

---

## Moderate Pitfalls

Mistakes that cause delays, technical debt, or degraded user experience.

---

### Pitfall 7: ReportLab Coordinate System Causes Layout Bugs

**What goes wrong:** Elements are positioned incorrectly or disappear entirely from the PDF. A "blank page" is generated even though the code runs without errors.

**Why it happens:** ReportLab uses a bottom-left origin coordinate system (like PostScript), not top-left (like HTML/CSS). The Y-axis is inverted from what most web developers expect. Translation and scaling operations are order-dependent -- getting the order wrong pushes content off-page silently.

**Prevention:**
- Use ReportLab's PLATYPUS high-level engine (SimpleDocTemplate, Frames, Flowables) instead of raw canvas operations. PLATYPUS handles positioning automatically.
- If using canvas directly, always calculate positions relative to page dimensions: `y = height - desired_top_margin - element_height`.
- Measurements are in points (1 point = 1/72 inch), not pixels. Use the `reportlab.lib.units` module (`mm`, `cm`, `inch`) for readable code.
- Set up a visual debugging mode that draws frame boundaries during development.

**Phase:** Phase 1 (Foundation) when building the PDF template engine.

**Confidence:** HIGH -- documented in ReportLab's official user guide (v4.4.9).

---

### Pitfall 8: A4 vs. Letter Page Size Mismatch

**What goes wrong:** EU users get Letter-sized PDFs that print with cropped content on A4 paper. US users get A4 PDFs that print with an awkward empty strip at the bottom.

**Why it happens:** ReportLab defaults to A4. Developers in the US may override to Letter and forget about international users, or vice versa. A4 is 595x842 points; Letter is 612x792 points. A4 is taller and narrower; Letter is wider and shorter. Content positioned absolutely for one size will overflow or leave gaps on the other.

**Prevention:**
- Determine page size from the user's region setting (already captured in the onboarding flow).
- Design templates using relative positioning (percentages of page width/height), not absolute point values. Use `width` and `height` variables extracted from the page size.
- Set margins in the same relative way: `margin = 20 * mm` works regardless of page size.
- Allow users to manually override page size in template settings.
- Test every template at both A4 and Letter sizes.

**Phase:** Phase 1 (Foundation). Build page-size awareness into the template engine from the start.

**Confidence:** HIGH -- documented in ReportLab official docs and resume formatting guides.

---

### Pitfall 9: python-docx Style Application Silently Fails

**What goes wrong:** You apply a style to a paragraph in python-docx (e.g., `paragraph.style = 'Heading 1'`), but the output document shows no styling change. No error is raised. The document just looks wrong.

**Why it happens:** python-docx can only use styles that are already defined in the base template document's `styles.xml`. If the style does not exist in the template, the assignment is silently ignored. The default python-docx template may not contain all the styles you need.

**Prevention:**
- Create a custom DOCX template in Microsoft Word that defines ALL styles you will use: heading styles, body text, bullet lists, date ranges, section separators, etc.
- Open this template with python-docx using `Document('your_template.docx')` instead of `Document()`.
- Never set `paragraph.text = "new text"` directly -- this destroys all run-level formatting. Instead, modify `paragraph.runs[0].text` to preserve styling.
- When using RichText in docxtpl, be aware that `{{r variable}}` strips character styling from the template position. Always specify the style explicitly in the RichText object.
- Test every style by opening the output in Microsoft Word (not just LibreOffice).

**Phase:** Phase 1 (Foundation) when building DOCX export.

**Confidence:** HIGH -- documented in python-docx official documentation and GitHub issues.

---

### Pitfall 10: AI Latency Makes the Product Feel Broken

**What goes wrong:** Users click "Improve this bullet" and wait 3-8 seconds with no feedback. They click again, triggering duplicate requests. The product feels slow and unresponsive compared to competitors.

**Why it happens:** OpenAI API latency is dominated by token generation time. GPT-4o-mini is faster than GPT-4o but still takes 1-3 seconds for a single bullet rewrite. Concurrent requests can see latency spikes up to 40 seconds due to OpenAI's concurrency throttling (separate from TPM/RPM limits). Network round-trips to US-based inference servers add additional latency for EU users.

**Prevention:**
- Use streaming responses (`stream=True`) and display partial results as they arrive. Show a typing indicator while streaming.
- Debounce/disable the button after click to prevent duplicate submissions.
- Set a low `max_tokens` limit for bullet rewrites (150-200 tokens is plenty for a single bullet point). Lower `max_tokens` reduces latency even when the model generates fewer tokens.
- Use stop sequences to prevent the model from generating unnecessary content.
- Implement optimistic UI: show a loading skeleton immediately, not after the API call starts.
- Cache generic improvements (action verb rewrites, cliche fixes) as specified in the project requirements. Only make fresh API calls for job-specific tailoring.
- Monitor OpenAI API latency with per-request timing. Set up alerts for p95 latency exceeding 5 seconds.
- Consider prompt caching for repeated system prompts (OpenAI supports this).

**Detection:** Average AI feature latency exceeding 3 seconds. Users clicking "improve" multiple times. High rate of abandoned AI requests.

**Phase:** Phase 2-3 (AI Integration). Build streaming and caching from the first AI feature.

**Confidence:** HIGH -- verified via OpenAI official rate limits documentation, production best practices guide, and developer community reports.

---

### Pitfall 11: OpenAI Rate Limits and Cost Spiral

**What goes wrong:** The app hits OpenAI rate limits during peak usage, causing 429 errors for users. Or costs spiral because every user action triggers an API call without budget controls.

**Why it happens:** OpenAI enforces both RPM (requests per minute) and TPM (tokens per minute) limits. These are shared across model families. A burst of concurrent users can exhaust limits quickly. GPT-4o-mini is cheap ($0.15/1M input, $0.60/1M output tokens) but costs accumulate: if each user session triggers 10-20 AI calls (bullet rewrites + ATS scoring + quality checks), costs per user can reach $0.05-$0.20. At 10K users/month, that is $500-$2,000/month in API costs alone.

**Prevention:**
- Implement exponential backoff with jitter on 429 responses using `tenacity` library.
- Set per-user rate limits: max N AI operations per session/day/month (depending on tier).
- Implement server-side request queuing to smooth out burst traffic.
- Build a per-request cost estimator: estimate token count before calling the API and enforce per-user and per-feature cost budgets.
- Set OpenAI organization-level spending caps as a safety net.
- Cache aggressively: store AI responses for identical inputs (same bullet text + same job context = same suggestions).
- Use the OpenAI Batch API for non-time-critical operations (full CV ATS scoring can tolerate a 5-10 second delay in exchange for 50% cost savings).
- Monitor daily/weekly API spend and set up alerts at 50%, 75%, and 90% of budget.

**Phase:** Phase 2-3 (AI Integration) and ongoing operational concern.

**Confidence:** HIGH -- verified via OpenAI official rate limits, cost optimization, and production best practices documentation.

---

### Pitfall 12: Template Inconsistency Across 8+ Templates

**What goes wrong:** Each template is implemented independently, leading to inconsistent spacing, font sizes, section ordering, date formats, and margin handling. Template A handles long job titles gracefully; Template B truncates them. Template C overflows to 3 pages; Template D crams everything into 1 page.

**Why it happens:** Without a shared template architecture, each template is a one-off implementation. Developers copy-paste code between templates, introduce subtle differences, and bug fixes in one template do not propagate to others.

**Prevention:**
- Build a shared template engine that separates data layout from visual style. Each template should be a "skin" (fonts, spacing, accent colors, section layout rules) applied to a common rendering pipeline.
- Define a template contract: what data each template receives, what sections it must support, how it handles overflow (page break rules).
- Create a template test suite: feed the same CV data to all templates and verify output programmatically (page count, no text overflow, all sections present, correct fonts).
- Handle edge cases uniformly: long job titles, many skills, short CVs, long CVs, missing optional sections.
- Use a template manifest that declares supported features, page size preferences, and section layout.

**Phase:** Phase 1 (Foundation). The template architecture decision affects every template built afterward.

**Confidence:** MEDIUM -- based on resume builder product reviews and general template system design patterns. Specific to this project's architecture.

---

### Pitfall 13: Markdown Bullet Input Renders Inconsistently

**What goes wrong:** Users type Markdown bullets (`- Led team of 5 engineers`) in the editor. The live HTML preview renders them one way. The PDF export renders them another way. The DOCX export renders them a third way. Bold/italic formatting is lost or doubled.

**Why it happens:** Three different rendering pipelines (HTML, ReportLab PDF, python-docx) each parse Markdown differently. HTML uses a Markdown-to-HTML library; PDF needs Markdown-to-ReportLab-Paragraph conversion; DOCX needs Markdown-to-python-docx-Run conversion. Each pipeline handles edge cases (nested lists, inline code, links, special characters) differently.

**Prevention:**
- Limit supported Markdown to a strict subset: bold (`**text**`), italic (`*text*`), unordered lists (`-`), and nothing else. Do NOT support headings, links, images, code blocks, or tables in bullet point input.
- Build a single Markdown parser that outputs an intermediate representation (IR), then write three renderers (HTML, ReportLab, python-docx) that consume the same IR.
- Test the same Markdown input across all three outputs and assert visual equivalence.
- Show users what Markdown is supported with a small hint/legend in the editor.

**Detection:** Visual differences between live preview and exported document. Users adding Markdown features that are not supported.

**Phase:** Phase 1 (Foundation). The Markdown parsing strategy must be consistent before any rendering pipeline is built.

**Confidence:** MEDIUM -- based on general Markdown rendering challenges and the specific multi-output architecture.

---

### Pitfall 14: Autosave Conflicts and Data Loss

**What goes wrong:** User edits on the frontend are lost because autosave fails silently (network issue, server error), or because two browser tabs edit the same CV simultaneously, causing one tab's saves to overwrite the other's.

**Why it happens:** Autosave implementations often fire-and-forget without confirming the save succeeded. Local storage backup exists but is not synchronized with the server. Multiple tabs/devices are not coordinated.

**Prevention:**
- Implement autosave with confirmation: show a subtle "Saved" indicator when the server confirms, and a visible "Unsaved changes" warning when save fails.
- Use optimistic concurrency control: include a version number or `updated_at` timestamp in every save. Reject saves where the server's version is newer than the client's version.
- Show a conflict resolution UI when a conflict is detected ("Your changes conflict with changes made in another tab. Which version do you want to keep?").
- Use local storage as a write-ahead log: write changes locally first, then sync to server. On load, compare local storage with server state and resolve.
- Set autosave interval to 2-5 seconds (not 500ms as specified -- 500ms is too aggressive and will overwhelm the backend with save requests).

**Detection:** Users reporting lost work. Server logs showing high rates of save conflicts.

**Phase:** Phase 1 (Foundation). Autosave is a core UX promise.

**Confidence:** MEDIUM -- based on general SaaS autosave patterns and the specific multi-tab challenge. The 500ms autosave interval in the spec is a specific concern.

---

## Minor Pitfalls

Mistakes that cause annoyance or minor technical debt but are fixable.

---

### Pitfall 15: ReportLab Disappearing Text (Frame Overflow)

**What goes wrong:** A section of the CV simply vanishes from the PDF. The PDF generates without any error or warning.

**Why it happens:** When text overflows a ReportLab frame, the excess text silently disappears rather than raising an error. This is one of the most insidious ReportLab behaviors.

**Prevention:**
- Always check `doc.build()` return value and handle `LayoutError` exceptions.
- Implement overflow detection: after building the PDF, verify that all expected sections are present in the output.
- Use `allowSplitting=True` on Flowables to allow content to break across pages.
- Log warnings when content is truncated or when a frame is overfull.

**Phase:** Phase 1 (Foundation).

**Confidence:** HIGH -- documented in ReportLab behavior reports and the developer blog "The curious case of the disappearing PDF text."

---

### Pitfall 16: DOCX Newlines and Special Characters

**What goes wrong:** Multi-line bullet points or text with special characters (`<`, `>`, `&`, `\n`) render incorrectly in the DOCX output. Newlines are converted to spaces. HTML entities appear as literal text.

**Why it happens:** python-docx and docxtpl handle newlines and special characters differently from HTML. Word XML requires `<w:br/>` for line breaks, not `\n`. Standard Jinja2 escaping treats text as HTML, not Word XML.

**Prevention:**
- Use RichText objects (if using docxtpl) for any text that might contain newlines.
- Sanitize all user input before inserting into DOCX: escape XML entities, convert `\n` to Word break elements.
- Build a text sanitization layer that handles both HTML preview output and DOCX output consistently.

**Phase:** Phase 1 (Foundation).

**Confidence:** HIGH -- documented in python-docx and docxtpl official documentation.

---

### Pitfall 17: PDF File Size Bloat

**What goes wrong:** Generated PDFs are 2-5 MB instead of the expected 50-200 KB. Email attachment limits are hit. Upload to job portals fails.

**Why it happens:** Full font embedding (without subsetting) includes the entire font file. Unoptimized images (profile photos for EU templates) are embedded at full resolution. Page compression is disabled by default in ReportLab.

**Prevention:**
- Enable page compression: `canvas.Canvas(..., pageCompression=1)` or `SimpleDocTemplate(..., pageCompression=1)`.
- ReportLab automatically subsets TTFonts (only embeds used characters), but verify this is working.
- Compress and resize any images (profile photos) to a maximum of 300 DPI and reasonable dimensions (e.g., 150x150 pixels for a headshot) before embedding.
- Set a target PDF size budget: CVs should be under 500 KB, ideally under 200 KB.

**Phase:** Phase 1 (Foundation).

**Confidence:** HIGH -- documented in ReportLab official user guide.

---

### Pitfall 18: Export Looks Unprofessional (Spacing/Alignment Details)

**What goes wrong:** The CV "looks fine" but feels amateurish compared to competitors. Margins are uneven, spacing between sections is inconsistent, text is justified (creating uneven word spacing), or font sizes are slightly off.

**Why it happens:** Developers focus on getting content to render and neglect the typographic details that make a document feel professional. Small details (consistent spacing, proper kerning, aligned dates, balanced margins) compound into overall impression.

**Prevention:**
- Define a typographic system for each template: base font size (10-11pt body), heading sizes (12-14pt), line height (1.15-1.3), section spacing (8-12pt before, 4-6pt after headings), margin size (0.5-1 inch).
- NEVER use justified text alignment. Left-align all body text (most ATS-friendly and most readable).
- Align dates to the right on the same line as job titles. This is a hallmark of professional CVs.
- Set margins to exactly 1 inch (72 points) as the default, with 0.75 inch as minimum for content-heavy CVs.
- Use a professional proofreading checklist before shipping each template: consistent spacing, no orphaned bullets, no widowed headings, no rivers of white space.

**Phase:** Phase 1 (Foundation) -- bake into the template system from the start.

**Confidence:** MEDIUM -- based on resume formatting best practices guides and competitor analysis.

---

### Pitfall 19: AI Hallucinating Fake Achievements

**What goes wrong:** The AI adds fabricated metrics, inflated numbers, or experiences the user never had to rewritten bullet points. "Managed a team" becomes "Led a cross-functional team of 15, driving $2.3M in revenue growth" when the user managed 2 people.

**Why it happens:** GPT models optimize for impressive-sounding output. Without explicit constraints, they will embellish and add plausible-sounding but fabricated details.

**Prevention:**
- Include strict anti-hallucination instructions in system prompts: "Only rephrase the user's existing content. Do NOT add metrics, numbers, team sizes, or achievements that are not present in the original text. Do NOT invent or extrapolate data."
- Show the original bullet prominently alongside AI suggestions so users can easily spot additions.
- Add a visual diff highlighting what changed between original and suggestion.
- Implement a post-generation validation step: compare AI output tokens against input tokens and flag any numbers/metrics not present in the original.

**Phase:** Phase 2-3 (AI Integration).

**Confidence:** MEDIUM-HIGH -- widely reported in AI resume builder reviews and GPT behavior documentation.

---

### Pitfall 20: Railway Deployment Constraints for PDF Generation

**What goes wrong:** PDF generation times out or runs out of memory on Railway's container infrastructure. Font files are not found after deployment. The application works locally but breaks in production.

**Why it happens:** Railway containers have memory limits (typically 512MB-8GB depending on plan). ReportLab with font loading and image processing can spike memory usage. Font files must be bundled with the application and referenced by absolute paths within the container. Railway uses ephemeral filesystem -- files generated at runtime are not persisted.

**Prevention:**
- Bundle font files in the application image (include in the Docker context or Python package).
- Use absolute paths relative to the application root for font file references.
- Generate PDFs to a temporary directory and serve/upload immediately. Do not rely on filesystem persistence.
- Set memory limits for the PDF generation worker and implement request queuing to prevent OOM kills.
- Consider using a separate worker service for PDF generation to isolate memory-intensive operations from the web server.
- Profile memory usage for a typical PDF generation run and ensure Railway plan has adequate memory.

**Phase:** Phase 1 (Foundation) -- deployment architecture must account for PDF generation from the start.

**Confidence:** MEDIUM -- based on general container deployment patterns. Railway-specific constraints should be validated during implementation.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Severity | Mitigation |
|-------------|---------------|----------|------------|
| Database Schema Design | Rigid data model cannot handle career edge cases (Pitfall 6) | CRITICAL | Study JSON Resume schema, support flexible dates, nested roles, dynamic sections |
| PDF Template Engine | Font embedding, coordinate system, A4/Letter, frame overflow (Pitfalls 1, 7, 8, 15) | CRITICAL | Use PLATYPUS, embed TTF fonts, relative positioning, overflow detection |
| DOCX Template Engine | Corrupted file warning, silent style failures, special chars (Pitfalls 3, 9, 16) | HIGH | Custom Word template, modify runs not paragraphs, test in Microsoft Word |
| ATS Compliance | Templates that break ATS parsing (Pitfall 2) | CRITICAL | Single-column, no tables, standard headings, standard fonts, test with parsers |
| AI Integration | AI detection, hallucination, latency, cost (Pitfalls 4, 10, 11, 19) | HIGH | Strict prompts, streaming, caching, cost budgets, anti-hallucination checks |
| GDPR / AI Data | Sending PII to US-based inference (Pitfall 5) | CRITICAL | DPA, data minimization, DPIA, consider Azure OpenAI for EU |
| Markdown Rendering | Inconsistent rendering across HTML/PDF/DOCX (Pitfall 13) | MODERATE | Restricted Markdown subset, shared parser with multiple renderers |
| Autosave | Data loss, conflicts, excessive save frequency (Pitfall 14) | HIGH | Optimistic concurrency, save confirmation, conflict resolution UI |
| Template System | Inconsistency across 8+ templates (Pitfall 12) | MODERATE | Shared template engine, template contract, automated test suite |
| Deployment | PDF generation memory/timeout on Railway (Pitfall 20) | MODERATE | Separate worker, bundle fonts, ephemeral filesystem awareness |
| Export Quality | Unprofessional spacing/alignment (Pitfall 18) | MODERATE | Typographic system, professional proofreading checklist per template |
| File Size | PDF bloat from fonts/images (Pitfall 17) | LOW | Compression, subsetting, image optimization, size budget |

---

## Top 5 "If You Only Fix Five Things" List

If time is limited, these are the five pitfalls that will cause the most damage if ignored:

1. **ATS Compliance (Pitfall 2)** -- The entire product premise fails if exported CVs do not parse in ATS systems. Enforce single-column, no tables, standard headings as an architectural constraint.

2. **Font Embedding (Pitfall 1)** -- PDFs that render incorrectly on the recruiter's machine are worse than no PDF at all. Embed fonts from day one.

3. **GDPR/AI Data (Pitfall 5)** -- Legal risk that can shut down the business. Sign the DPA, implement data minimization, and consider Azure OpenAI before writing the first line of AI code.

4. **Data Model Flexibility (Pitfall 6)** -- The hardest thing to change post-launch. Get the schema right for edge cases (freelancers, career changers, international users) before building on top of it.

5. **AI Content Quality (Pitfall 4)** -- If AI features make users' applications worse, the product's reputation is destroyed. Invest heavily in prompt engineering and never auto-apply suggestions.

---

## Sources

### Official Documentation (HIGH confidence)
- [ReportLab User Guide v4.4.9](https://docs.reportlab.com/reportlab/userguide/ch3_fonts/) -- font embedding, coordinate system, page sizes
- [ReportLab Developer FAQs](https://docs.reportlab.com/developerfaqs/) -- known issues and workarounds
- [python-docx Documentation v1.2.0](https://python-docx.readthedocs.io/en/latest/) -- style application, document structure
- [python-docx GitHub Issues #446, #936, #1292](https://github.com/python-openxml/python-docx/issues) -- corrupted file warning, default template issues
- [OpenAI Rate Limits](https://platform.openai.com/docs/guides/rate-limits) -- RPM/TPM limits, shared limits
- [OpenAI Production Best Practices](https://platform.openai.com/docs/guides/production-best-practices) -- error handling, monitoring
- [OpenAI Cost Optimization](https://platform.openai.com/docs/guides/cost-optimization) -- token reduction strategies
- [OpenAI Data Processing Addendum](https://openai.com/policies/data-processing-addendum/) -- DPA terms
- [OpenAI Data Residency for API](https://help.openai.com/en/articles/10503543-data-residency-for-the-openai-api) -- EU residency limitations
- [OpenAI Enterprise Privacy](https://openai.com/enterprise-privacy/) -- data handling policies
- [JSON Resume Schema](https://jsonresume.org/schema) -- CV data model reference
- [Schema Resume](https://schema-resume.org/) -- alternative CV schema with semantic web support

### Industry Sources (MEDIUM confidence)
- [Jobscan ATS Formatting Mistakes](https://www.jobscan.co/blog/ats-formatting-mistakes/) -- ATS parsing failures
- [Careerflow ATS Resume Mistakes 2026](https://www.careerflow.ai/blog/ats-resume-mistakes-to-avoid) -- ATS compatibility guide
- [Resumly ATS Parsing Issues](https://www.resumly.ai/blog/how-to-fix-formatting-issues-that-break-ats-parsing) -- formatting fixes
- [SecurePrivacy GDPR Compliance Guide 2026](https://secureprivacy.ai/blog/gdpr-compliance-2026) -- GDPR amendment updates
- [Sprinto GDPR for SaaS](https://sprinto.com/blog/gdpr-for-saas/) -- SaaS compliance requirements
- [LegalNodes ChatGPT Privacy Risks](https://www.legalnodes.com/article/chatgpt-privacy-risks) -- GDPR + OpenAI analysis
- [Simpliant GDPR + ChatGPT API](https://simpliant.eu/insights/GDPR-requirements-when-using-chatgpt-api) -- DPA requirements
- [Yotru AI Resume Builder Problems 2026](https://yotru.com/blog/the-new-generation-of-ai-resume-builders-what-we-learned-and-how-yotru-solves-it) -- AI resume builder pitfalls
- [SigNoz OpenAI Latency Optimization](https://signoz.io/guides/open-ai-api-latency/) -- latency reduction strategies
- [Sedai OpenAI Cost Management 2025](https://sedai.io/blog/how-to-optimize-openai-costs-in-2025) -- cost control strategies

### Community/Review Sources (LOW-MEDIUM confidence)
- [PeaTeaSea ReportLab Disappearing Text](https://peateasea.de/reportlab-vanishing-text-bug/) -- frame overflow behavior
- [ReportLab Mailing List](https://groups.google.com/g/reportlab-users) -- community issue reports
- [Trustpilot Resume Builder Reviews](https://www.trustpilot.com/review/www.resumebuilder.com) -- UX frustration reports
- [OpenAI Developer Community - Concurrency Rate Limiting](https://community.openai.com/t/concurrency-rate-limiting-a-10-000-issue/907411) -- concurrency latency spikes
- [Toolify AI - ChatGPT Resume Pitfalls](https://www.toolify.ai/ai-news/chatgpt-resume-writing-6-pitfalls-to-avoid-in-2025-3391774) -- AI detection risks
