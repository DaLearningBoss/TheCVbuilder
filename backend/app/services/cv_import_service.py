import io
import json
import logging
import uuid

from openai import OpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a professional CV/resume parser. Given raw text extracted from a CV/resume document, you must parse it into structured JSON.

Return ONLY valid JSON matching this exact schema:
{
  "personal_details": {
    "full_name": "string or null",
    "email": "string or null",
    "phone": "string or null",
    "location": "string or null",
    "linkedin": "string or null",
    "website": "string or null"
  },
  "summary": {
    "text": "string or null"
  },
  "experience": [
    {
      "company": "string",
      "title": "string",
      "location": "string or null",
      "start_date": "YYYY-MM or null",
      "end_date": "YYYY-MM or null",
      "current": false,
      "bullets": ["string"]
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string",
      "field": "string or null",
      "start_date": "YYYY-MM or null",
      "end_date": "YYYY-MM or null",
      "bullets": ["string"]
    }
  ],
  "skills": {
    "items": ["string"]
  },
  "certifications": [
    {
      "name": "string",
      "issuer": "string or null",
      "date": "YYYY-MM or null",
      "url": "string or null"
    }
  ],
  "projects": [
    {
      "name": "string",
      "url": "string or null",
      "description": "string or null",
      "bullets": ["string"]
    }
  ]
}

Rules:
- Extract ALL information present in the text
- Use YYYY-MM format for dates (e.g. "2023-06"). If only a year is given, use "YYYY-01"
- If a section has no data in the CV, use null for objects or empty arrays for lists
- Set "current" to true if the experience is ongoing (e.g. "Present", "Current")
- For skills, split comma-separated or bullet-listed skills into individual items
- Keep bullet points concise and as they appear in the original text
- Do NOT invent or fabricate any information not present in the text
- If summary/objective/profile section exists, put it in "summary.text"
- Preserve the original wording as much as possible"""


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from a PDF file using pdfplumber."""
    import pdfplumber

    text_parts = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text_parts.append(page_text)

    return "\n\n".join(text_parts)


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from a DOCX file using python-docx."""
    from docx import Document

    doc = Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n".join(paragraphs)


def _add_ids(parsed: dict) -> dict:
    """Add UUID ids to array entries that need them."""
    for key in ("experience", "education", "certifications", "projects"):
        entries = parsed.get(key)
        if isinstance(entries, list):
            for entry in entries:
                if isinstance(entry, dict) and "id" not in entry:
                    entry["id"] = str(uuid.uuid4())
    return parsed


def _clean_nulls(parsed: dict) -> dict:
    """Remove top-level keys that are null or empty to keep the content clean."""
    cleaned = {}
    for key, value in parsed.items():
        if value is None:
            continue
        if isinstance(value, list) and len(value) == 0:
            continue
        if isinstance(value, dict) and all(v is None for v in value.values()):
            continue
        cleaned[key] = value
    return cleaned


def parse_cv_text(raw_text: str) -> dict:
    """Call OpenAI to parse raw CV text into structured CVContent JSON."""
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    # Cap input to ~15k chars to stay within reasonable token limits
    truncated = raw_text[:15000]

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Parse this CV/resume text:\n\n{truncated}"},
        ],
        temperature=0.1,
    )

    content = response.choices[0].message.content
    parsed = json.loads(content)
    parsed = _add_ids(parsed)
    parsed = _clean_nulls(parsed)
    return parsed
