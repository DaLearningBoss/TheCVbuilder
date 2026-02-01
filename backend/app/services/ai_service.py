import json
import logging

from openai import OpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)

TONE_INSTRUCTIONS = {
    "conservative": "Use formal, traditional corporate language. Keep phrasing professional and conventional.",
    "modern": "Use action-oriented, metrics-focused, concise language. Start with strong verbs and quantify impact where possible.",
    "executive": "Use strategic, leadership-focused, high-impact language. Emphasize business outcomes, vision, and influence.",
}

SYSTEM_PROMPT = """You are a professional CV/resume writing assistant. Given a bullet point from a CV, you produce 2-3 improved rewrites.

Return ONLY valid JSON matching this schema:
{
  "suggestions": [
    {"text": "improved bullet text", "rationale": "brief explanation of what changed and why"}
  ]
}

Rules:
- Provide exactly 2-3 suggestions
- Each suggestion should take a different approach to improving the bullet
- Keep suggestions concise and appropriate for a CV bullet point
- The rationale should be 1-2 sentences explaining the improvement
- Do NOT invent facts, metrics, or accomplishments not implied by the original
- Preserve the core meaning of the original bullet"""


def improve_bullet(
    bullet: str,
    context: dict,
    tone: str,
) -> list[dict]:
    """Call OpenAI to generate improved bullet suggestions."""
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    tone_instruction = TONE_INSTRUCTIONS.get(tone, TONE_INSTRUCTIONS["modern"])

    user_parts = [f'Improve this CV bullet point:\n"{bullet}"']

    if context.get("job_title"):
        user_parts.append(f"Job title: {context['job_title']}")
    if context.get("company"):
        user_parts.append(f"Company: {context['company']}")
    if context.get("section"):
        user_parts.append(f"CV section: {context['section']}")
    if context.get("target_role"):
        user_parts.append(f"Target role: {context['target_role']}")
    if context.get("institution"):
        user_parts.append(f"Institution: {context['institution']}")
    if context.get("degree"):
        user_parts.append(f"Degree: {context['degree']}")
    if context.get("field"):
        user_parts.append(f"Field of study: {context['field']}")
    if context.get("project_name"):
        user_parts.append(f"Project: {context['project_name']}")

    user_parts.append(f"\nTone: {tone_instruction}")

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": "\n".join(user_parts)},
        ],
        temperature=0.8,
    )

    content = response.choices[0].message.content
    data = json.loads(content)
    return data["suggestions"]
