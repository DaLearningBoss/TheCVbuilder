import json
import logging

from openai import OpenAI

from app.core.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a CV/resume analysis assistant. Given a job description and a CV's content, you extract keywords from the job description and compare them against the CV.

Return ONLY valid JSON matching this schema:
{
  "matched_keywords": [
    {"keyword": "Python", "found_in": ["experience", "skills"]}
  ],
  "missing_keywords": [
    {"keyword": "Kubernetes", "importance": "high", "suggestion": "Consider adding container orchestration experience to your skills section"}
  ],
  "overall_match_score": 72,
  "summary": "Your CV covers most core requirements but is missing key cloud infrastructure skills."
}

Rules:
- Extract 10-25 relevant keywords/skills/requirements from the job description
- Compare each against ALL sections of the CV content (experience bullets, skills, summary, education, projects, certifications)
- For matched_keywords, list which CV sections contain each keyword
- For missing_keywords, assign importance ("high", "medium", or "low") and provide a specific, actionable suggestion for how to incorporate it
- overall_match_score is 0-100 based on how well the CV covers the JD requirements
- summary should be 1-2 sentences of actionable advice
- Be thorough but avoid overly generic keywords like "communication" unless the JD specifically emphasizes them"""


def analyze_job_description(
    job_description: str,
    cv_content: dict,
    target_role: str | None = None,
) -> dict:
    """Call OpenAI to analyze a job description against CV content."""
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    user_parts = [
        f"Job Description:\n{job_description}",
        f"\nCV Content:\n{json.dumps(cv_content, indent=2)}",
    ]

    if target_role:
        user_parts.append(f"\nTarget Role: {target_role}")

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": "\n".join(user_parts)},
        ],
        temperature=0.3,
    )

    content = response.choices[0].message.content
    return json.loads(content)
