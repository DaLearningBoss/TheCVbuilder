"""Smart filename generation for exported CVs."""

from __future__ import annotations

import re
import unicodedata


def _sanitize(text: str) -> str:
    """Normalize unicode, strip accents, replace non-alphanumeric chars with hyphens."""
    # Normalize to decomposed form, then strip combining characters (accents)
    nfkd = unicodedata.normalize("NFKD", text)
    ascii_text = nfkd.encode("ascii", "ignore").decode("ascii")
    # Replace non-alphanumeric runs with a single hyphen
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_text)
    # Strip leading/trailing hyphens
    return cleaned.strip("-")


def generate_filename(
    full_name: str | None,
    target_role: str | None,
    extension: str,
) -> str:
    """Generate a smart filename like 'John-Smith-Resume.pdf'.

    If target_role is provided: 'John-Smith-Software-Engineer-Resume.pdf'.
    Falls back to 'Resume.pdf' if no name is available.
    """
    parts: list[str] = []

    if full_name and full_name.strip():
        parts.append(_sanitize(full_name))

    if target_role and target_role.strip():
        parts.append(_sanitize(target_role))

    parts.append("Resume")

    filename = "-".join(parts)
    return f"{filename}.{extension}"
