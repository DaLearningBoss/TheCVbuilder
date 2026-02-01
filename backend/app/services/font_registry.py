"""Font discovery, registration, and resolution for ReportLab PDF generation."""

from __future__ import annotations

import logging
import os
import platform
import re

from reportlab.lib.fonts import addMapping
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

logger = logging.getLogger(__name__)

# Maps logical font family name → TTF filenames for each variant.
# Keys: (regular, bold, italic, boldItalic).
FONT_MAP: dict[str, dict[str, str]] = {
    "Arial": {
        "regular": "Arial.ttf",
        "bold": "Arial Bold.ttf",
        "italic": "Arial Italic.ttf",
        "boldItalic": "Arial Bold Italic.ttf",
    },
    "Calibri": {
        "regular": "Calibri.ttf",
        "bold": "Calibrib.ttf",
        "italic": "Calibrii.ttf",
        "boldItalic": "Calibriz.ttf",
    },
    "Cambria": {
        "regular": "Cambria.ttf",
        "bold": "Cambriab.ttf",
        "italic": "Cambriai.ttf",
        "boldItalic": "Cambriaz.ttf",
    },
    "Garamond": {
        "regular": "Garamond.ttf",
        "bold": "Garamond-Bold.ttf",
        "italic": "Garamond-Italic.ttf",
        "boldItalic": "Garamond-Bold.ttf",
    },
    "Georgia": {
        "regular": "Georgia.ttf",
        "bold": "Georgia Bold.ttf",
        "italic": "Georgia Italic.ttf",
        "boldItalic": "Georgia Bold Italic.ttf",
    },
    "Helvetica": {
        # Helvetica is built into ReportLab — no TTF needed.
        # We handle this specially in _register_font_family.
    },
    "Times New Roman": {
        "regular": "Times New Roman.ttf",
        "bold": "Times New Roman Bold.ttf",
        "italic": "Times New Roman Italic.ttf",
        "boldItalic": "Times New Roman Bold Italic.ttf",
    },
    "Verdana": {
        "regular": "Verdana.ttf",
        "bold": "Verdana Bold.ttf",
        "italic": "Verdana Italic.ttf",
        "boldItalic": "Verdana Bold Italic.ttf",
    },
}

# Registered font names (populated by init_fonts)
_registered: set[str] = set()

# Fallback chain: if a requested font is not available, try these in order.
_FALLBACK_CHAIN = ["Helvetica", "Arial", "Times New Roman"]


def _get_font_dirs() -> list[str]:
    """Return platform-specific directories to search for TTF fonts."""
    system = platform.system()
    dirs: list[str] = []
    if system == "Darwin":
        dirs = [
            "/Library/Fonts",
            "/System/Library/Fonts",
            "/System/Library/Fonts/Supplemental",
            os.path.expanduser("~/Library/Fonts"),
        ]
    elif system == "Linux":
        dirs = [
            "/usr/share/fonts/truetype",
            "/usr/share/fonts/truetype/liberation",
            "/usr/share/fonts/truetype/msttcorefonts",
            "/usr/share/fonts",
            "/usr/local/share/fonts",
        ]
    else:
        # Windows
        dirs = [
            os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts"),
        ]
    return [d for d in dirs if os.path.isdir(d)]


def _find_ttf(filename: str, dirs: list[str]) -> str | None:
    """Search for a TTF file across directories, case-insensitive."""
    lower = filename.lower()
    for d in dirs:
        for root, _subdirs, files in os.walk(d):
            for f in files:
                if f.lower() == lower:
                    return os.path.join(root, f)
    return None


def _register_font_family(name: str, paths: dict[str, str | None]) -> bool:
    """Register all available variants of a font family with ReportLab."""
    # Need at least the regular variant
    if not paths.get("regular"):
        return False

    rl_name = name.replace(" ", "")  # e.g., "TimesNewRoman"

    try:
        pdfmetrics.registerFont(TTFont(rl_name, paths["regular"]))
        if paths.get("bold"):
            pdfmetrics.registerFont(TTFont(f"{rl_name}-Bold", paths["bold"]))
        if paths.get("italic"):
            pdfmetrics.registerFont(TTFont(f"{rl_name}-Italic", paths["italic"]))
        if paths.get("boldItalic"):
            pdfmetrics.registerFont(TTFont(f"{rl_name}-BoldItalic", paths["boldItalic"]))

        # Register font family mappings for automatic bold/italic selection
        addMapping(rl_name, 0, 0, rl_name)
        addMapping(rl_name, 1, 0, f"{rl_name}-Bold" if paths.get("bold") else rl_name)
        addMapping(rl_name, 0, 1, f"{rl_name}-Italic" if paths.get("italic") else rl_name)
        addMapping(rl_name, 1, 1, f"{rl_name}-BoldItalic" if paths.get("boldItalic") else rl_name)

        _registered.add(name)
        return True
    except Exception as e:
        logger.warning("Failed to register font '%s': %s", name, e)
        return False


def init_fonts() -> None:
    """Discover and register all available ATS-safe fonts. Call once at startup."""
    dirs = _get_font_dirs()
    logger.info("Font search directories: %s", dirs)

    for family_name, filenames in FONT_MAP.items():
        if family_name == "Helvetica":
            # Built-in to ReportLab, always available
            _registered.add("Helvetica")
            logger.info("Font 'Helvetica' is built-in (always available)")
            continue

        if not filenames:
            continue

        paths: dict[str, str | None] = {}
        for variant, fname in filenames.items():
            paths[variant] = _find_ttf(fname, dirs)

        if _register_font_family(family_name, paths):
            logger.info("Registered font '%s'", family_name)
        else:
            logger.warning("Font '%s' not found — will use fallback", family_name)

    logger.info("Registered fonts: %s", sorted(_registered))


def resolve_font(css_font_family: str) -> str:
    """Parse a CSS font-family string and return the first registered ReportLab font name.

    Returns the internal ReportLab name (spaces stripped) for TTF fonts,
    or the built-in name for Helvetica.
    """
    # Parse CSS font-family: split by comma, strip quotes and whitespace
    candidates = [
        re.sub(r"['\"]", "", part).strip()
        for part in css_font_family.split(",")
    ]

    for candidate in candidates:
        if candidate in _registered:
            if candidate == "Helvetica":
                return "Helvetica"
            return candidate.replace(" ", "")

    # Try fallback chain
    for fb in _FALLBACK_CHAIN:
        if fb in _registered:
            if fb == "Helvetica":
                return "Helvetica"
            return fb.replace(" ", "")

    # Last resort: ReportLab built-in Helvetica
    return "Helvetica"


def pt_to_points(value: str) -> float:
    """Convert a CSS-like size string ('11pt', '48px', '0.6in') to ReportLab points.

    1pt = 1 point, 1px ≈ 0.75 points (at 96dpi), 1in = 72 points.
    """
    value = value.strip().lower()
    if value.endswith("in"):
        return float(value[:-2]) * 72
    if value.endswith("pt"):
        return float(value[:-2])
    if value.endswith("px"):
        return float(value[:-2]) * 0.75
    # Bare number: assume points
    return float(value)
