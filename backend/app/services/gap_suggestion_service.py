import json
import logging

from openai import OpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a career coaching assistant helping candidates address employment gaps in their CV/resume.

Given an employment gap period and surrounding context, suggest 2-3 ways to positively frame or fill the gap.

Return ONLY valid JSON matching this schema:
{
  "suggestions": [
    {
      "framing_type": "freelance",
      "title": "Freelance Software Consultant",
      "description": "Independent consulting work for various clients focusing on web application development.",
      "rationale": "Freelance framing shows initiative and continuous skill development during the gap."
    }
  ]
}

Rules:
- Provide exactly 2-3 suggestions
- framing_type must be one of: "freelance", "education", "project", "personal", "career_break"
- title should be a concise role/activity title suitable for a CV
- description should be 1-2 sentences that could appear on a CV
- rationale should explain why this framing works well for the candidate's situation
- Be realistic and honest — do not suggest fabricating experience
- Tailor suggestions to the candidate's career context when available"""


def suggest_gap_framing(
    gap_start: str,
    gap_end: str,
    gap_months: int,
    role_before: str | None = None,
    role_after: str | None = None,
    cv_context: dict | None = None,
) -> list[dict]:
    """Call OpenAI to generate gap framing suggestions."""
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    user_parts = [
        f"Employment gap: {gap_start} to {gap_end} ({gap_months} months)",
    ]

    if role_before:
        user_parts.append(f"Role before gap: {role_before}")
    if role_after:
        user_parts.append(f"Role after gap: {role_after}")
    if cv_context:
        user_parts.append(f"CV context: {json.dumps(cv_context)}")

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": "\n".join(user_parts)},
        ],
        temperature=0.7,
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return data["suggestions"]
