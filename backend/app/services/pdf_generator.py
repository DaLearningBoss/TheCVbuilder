"""PDF generation service using ReportLab Platypus."""

from __future__ import annotations

from io import BytesIO
from typing import Any

from reportlab.lib import colors as rl_colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.services.font_registry import pt_to_points, resolve_font
from app.services.templates import get_template, merge_customization

# Section labels (default)
SECTION_LABELS: dict[str, str] = {
    "personal_details": "Personal Details",
    "summary": "Summary",
    "experience": "Experience",
    "education": "Education",
    "skills": "Skills",
    "certifications": "Certifications",
    "projects": "Projects",
}

BULLET_CHARS: dict[str, str] = {
    "disc": "\u2022",
    "dash": "\u2013",
    "square": "\u25AA",
    "none": "",
}

PAGE_SIZES = {
    "letter": letter,
    "a4": A4,
}


def _hex_to_color(hex_str: str) -> rl_colors.Color:
    """Convert a hex color string to a ReportLab Color."""
    hex_str = hex_str.lstrip("#")
    r = int(hex_str[0:2], 16) / 255.0
    g = int(hex_str[2:4], 16) / 255.0
    b = int(hex_str[4:6], 16) / 255.0
    return rl_colors.Color(r, g, b)


def _get_section_label(key: str, section_meta: dict | None) -> str:
    """Get display label for a section, respecting custom labels."""
    if section_meta and key in section_meta:
        custom = section_meta[key].get("customLabel")
        if custom:
            return custom
    return SECTION_LABELS.get(key, key.replace("_", " ").title())


def _build_styles(merged: dict, body_font: str, heading_font: str) -> dict[str, ParagraphStyle]:
    """Build all ParagraphStyles from merged template config."""
    typo = merged["typography"]
    clrs = merged["colors"]
    layout = merged["layout"]

    text_color = _hex_to_color(clrs["text"])
    primary_color = _hex_to_color(clrs["primary"])
    secondary_color = _hex_to_color(clrs["secondary"])
    line_height = float(typo["lineHeight"])

    name_size = pt_to_points(layout["nameSize"])
    heading_size = pt_to_points(typo["headingSize"])
    subheading_size = pt_to_points(typo["subheadingSize"])
    body_size = pt_to_points(typo["bodySize"])
    small_size = pt_to_points(typo["smallSize"])

    alignment = TA_CENTER if layout["headerAlignment"] == "center" else TA_LEFT

    return {
        "name": ParagraphStyle(
            "CVName",
            fontName=heading_font,
            fontSize=name_size,
            leading=name_size * 1.2,
            textColor=text_color,
            alignment=alignment,
            spaceAfter=0,
        ),
        "contact": ParagraphStyle(
            "CVContact",
            fontName=body_font,
            fontSize=small_size,
            leading=small_size * line_height,
            textColor=secondary_color,
            alignment=alignment,
            spaceAfter=0,
        ),
        "heading": ParagraphStyle(
            "CVHeading",
            fontName=heading_font,
            fontSize=heading_size,
            leading=heading_size * line_height,
            textColor=primary_color,
            spaceAfter=0,
        ),
        "subheading": ParagraphStyle(
            "CVSubheading",
            fontName=body_font,
            fontSize=subheading_size,
            leading=subheading_size * line_height,
            textColor=text_color,
            spaceAfter=0,
        ),
        "subheading_bold": ParagraphStyle(
            "CVSubheadingBold",
            fontName=f"{body_font}-Bold" if body_font != "Helvetica" else "Helvetica-Bold",
            fontSize=subheading_size,
            leading=subheading_size * line_height,
            textColor=text_color,
            spaceAfter=0,
        ),
        "body": ParagraphStyle(
            "CVBody",
            fontName=body_font,
            fontSize=body_size,
            leading=body_size * line_height,
            textColor=text_color,
            spaceAfter=0,
        ),
        "small": ParagraphStyle(
            "CVSmall",
            fontName=body_font,
            fontSize=small_size,
            leading=small_size * line_height,
            textColor=secondary_color,
            spaceAfter=0,
        ),
        "bullet": ParagraphStyle(
            "CVBullet",
            fontName=body_font,
            fontSize=body_size,
            leading=body_size * line_height,
            textColor=text_color,
            leftIndent=16,
            firstLineIndent=-12,
            spaceAfter=0,
        ),
    }


def _make_divider(merged: dict) -> list:
    """Create flowable(s) for section dividers."""
    layout = merged["layout"]
    clrs = merged["colors"]
    divider_type = layout["sectionDivider"]
    divider_color = _hex_to_color(clrs["divider"])

    if divider_type == "none":
        return []
    if divider_type == "line":
        return [HRFlowable(width="100%", thickness=0.75, color=divider_color, spaceAfter=0, spaceBefore=0)]
    if divider_type == "thick-line":
        return [HRFlowable(width="100%", thickness=2, color=divider_color, spaceAfter=0, spaceBefore=0)]
    if divider_type == "double-line":
        return [
            HRFlowable(width="100%", thickness=0.75, color=divider_color, spaceAfter=1.5, spaceBefore=0),
            HRFlowable(width="100%", thickness=0.75, color=divider_color, spaceAfter=0, spaceBefore=0),
        ]
    if divider_type == "dots":
        return [HRFlowable(width="100%", thickness=1.5, color=divider_color, dash=(2, 2), spaceAfter=0, spaceBefore=0)]
    return []


def _xml_escape(text: str) -> str:
    """Escape text for use in ReportLab Paragraph XML."""
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def _render_header(
    content: dict,
    styles: dict[str, ParagraphStyle],
    merged: dict,
) -> list:
    """Render personal details header."""
    story: list = []
    personal = content.get("personal_details", {})
    if not personal:
        return story

    name = personal.get("full_name", "")
    if name:
        story.append(Paragraph(_xml_escape(name), styles["name"]))
        story.append(Spacer(1, pt_to_points(merged["spacing"]["lineGap"])))

    contact_parts: list[str] = []
    for field in ("email", "phone", "location", "linkedin", "website"):
        val = personal.get(field)
        if val:
            contact_parts.append(_xml_escape(val))

    if contact_parts:
        story.append(Paragraph("  |  ".join(contact_parts), styles["contact"]))

    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _render_summary(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
) -> list:
    """Render summary section."""
    story: list = []
    summary = content.get("summary", {})
    text = summary.get("text", "")
    if not text:
        return story

    story.extend(_make_divider(merged))
    story.append(Spacer(1, pt_to_points(merged["spacing"]["lineGap"])))
    story.append(Paragraph(label.upper(), styles["heading"]))
    story.append(Spacer(1, pt_to_points(merged["spacing"]["lineGap"])))
    story.append(Paragraph(_xml_escape(text), styles["body"]))
    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _format_date_range(entry: dict) -> str:
    """Format start/end dates for experience/education entries."""
    if entry.get("current"):
        start = entry.get("start_date", "")
        return f"{start} - Present" if start else "Present"
    start = entry.get("start_date", "")
    end = entry.get("end_date", "")
    if start or end:
        return f"{start} - {end}"
    return ""


def _render_title_with_date(
    title_text: str,
    date_text: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
    available_width: float,
) -> list:
    """Render a title line with optional date on the right or below."""
    story: list = []
    date_position = merged["layout"]["datePosition"]

    if date_position == "right" and date_text:
        # Use a two-column table for title | date layout
        title_para = Paragraph(title_text, styles["subheading_bold"])
        date_para = Paragraph(_xml_escape(date_text), styles["small"])
        t = Table(
            [[title_para, date_para]],
            colWidths=[available_width * 0.75, available_width * 0.25],
        )
        t.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (1, 0), (1, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        story.append(t)
    else:
        story.append(Paragraph(title_text, styles["subheading_bold"]))
        if date_text:
            story.append(Spacer(1, pt_to_points(merged["spacing"]["lineGap"])))
            story.append(Paragraph(_xml_escape(date_text), styles["small"]))

    return story


def _render_bullets(
    bullets: list[str],
    bullet_char: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
) -> list:
    """Render a bullet list."""
    story: list = []
    line_gap = pt_to_points(merged["spacing"]["lineGap"])
    if not bullets:
        return story
    story.append(Spacer(1, line_gap))
    for bullet_text in bullets:
        if not bullet_text:
            continue
        if bullet_char:
            text = f"{bullet_char}  {_xml_escape(bullet_text)}"
        else:
            text = _xml_escape(bullet_text)
        story.append(Paragraph(text, styles["bullet"]))
        story.append(Spacer(1, line_gap))
    return story


def _render_experience(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
    available_width: float,
) -> list:
    """Render experience section."""
    story: list = []
    entries = content.get("experience", [])
    if not entries:
        return story

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    item_gap = pt_to_points(merged["spacing"]["itemGap"])
    line_gap = pt_to_points(merged["spacing"]["lineGap"])

    story.extend(_make_divider(merged))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(label.upper(), styles["heading"]))

    for entry in entries:
        story.append(Spacer(1, item_gap))

        # Build title line
        parts: list[str] = []
        if entry.get("title"):
            parts.append(f"<b>{_xml_escape(entry['title'])}</b>")
        if entry.get("company"):
            sep = "  |  " if parts else ""
            parts.append(f"{sep}{_xml_escape(entry['company'])}")

        title_text = "".join(parts)
        date_str = _format_date_range(entry)
        story.extend(_render_title_with_date(title_text, date_str, styles, merged, available_width))

        # Location
        if entry.get("location"):
            story.append(Paragraph(_xml_escape(entry["location"]), styles["small"]))

        # Bullets
        story.extend(_render_bullets(entry.get("bullets", []), bullet_char, styles, merged))

    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _render_education(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
    available_width: float,
) -> list:
    """Render education section."""
    story: list = []
    entries = content.get("education", [])
    if not entries:
        return story

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    item_gap = pt_to_points(merged["spacing"]["itemGap"])
    line_gap = pt_to_points(merged["spacing"]["lineGap"])

    story.extend(_make_divider(merged))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(label.upper(), styles["heading"]))

    for entry in entries:
        story.append(Spacer(1, item_gap))

        # Institution
        inst = entry.get("institution", "")
        title_text = f"<b>{_xml_escape(inst)}</b>" if inst else ""
        date_str = _format_date_range(entry)
        story.extend(_render_title_with_date(title_text, date_str, styles, merged, available_width))

        # Degree line
        degree_parts = [entry.get("degree", ""), entry.get("field", "")]
        degree_line = " in ".join(p for p in degree_parts if p)
        if degree_line:
            story.append(Spacer(1, line_gap))
            story.append(Paragraph(_xml_escape(degree_line), styles["body"]))

        # Bullets
        story.extend(_render_bullets(entry.get("bullets", []), bullet_char, styles, merged))

    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _render_skills(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
) -> list:
    """Render skills section."""
    story: list = []
    skills = content.get("skills", {})
    items = skills.get("items", [])
    if not items:
        return story

    line_gap = pt_to_points(merged["spacing"]["lineGap"])

    story.extend(_make_divider(merged))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(label.upper(), styles["heading"]))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(_xml_escape(", ".join(items)), styles["body"]))
    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _render_certifications(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
    available_width: float,
) -> list:
    """Render certifications section."""
    story: list = []
    entries = content.get("certifications", [])
    if not entries:
        return story

    item_gap = pt_to_points(merged["spacing"]["itemGap"])
    line_gap = pt_to_points(merged["spacing"]["lineGap"])

    story.extend(_make_divider(merged))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(label.upper(), styles["heading"]))

    for entry in entries:
        story.append(Spacer(1, item_gap))

        # Name + issuer line with date
        parts: list[str] = []
        if entry.get("name"):
            parts.append(f"<b>{_xml_escape(entry['name'])}</b>")
        if entry.get("issuer"):
            parts.append(f"  {_xml_escape(entry['issuer'])}")

        title_text = "".join(parts)
        date_str = entry.get("date", "")
        if date_str:
            title_para = Paragraph(title_text, styles["subheading_bold"])
            date_para = Paragraph(_xml_escape(date_str), styles["small"])
            t = Table(
                [[title_para, date_para]],
                colWidths=[available_width * 0.75, available_width * 0.25],
            )
            t.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ]))
            story.append(t)
        else:
            story.append(Paragraph(title_text, styles["subheading_bold"]))

    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


def _render_projects(
    content: dict,
    label: str,
    styles: dict[str, ParagraphStyle],
    merged: dict,
) -> list:
    """Render projects section."""
    story: list = []
    entries = content.get("projects", [])
    if not entries:
        return story

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    item_gap = pt_to_points(merged["spacing"]["itemGap"])
    line_gap = pt_to_points(merged["spacing"]["lineGap"])

    story.extend(_make_divider(merged))
    story.append(Spacer(1, line_gap))
    story.append(Paragraph(label.upper(), styles["heading"]))

    for entry in entries:
        story.append(Spacer(1, item_gap))

        # Name + URL
        parts: list[str] = []
        if entry.get("name"):
            parts.append(f"<b>{_xml_escape(entry['name'])}</b>")
        if entry.get("url"):
            parts.append(f"  <font color='#{merged['colors']['secondary'].lstrip('#')}'>{_xml_escape(entry['url'])}</font>")

        if parts:
            story.append(Paragraph("".join(parts), styles["subheading_bold"]))

        # Description
        if entry.get("description"):
            story.append(Spacer(1, line_gap))
            story.append(Paragraph(_xml_escape(entry["description"]), styles["body"]))

        # Bullets
        story.extend(_render_bullets(entry.get("bullets", []), bullet_char, styles, merged))

    story.append(Spacer(1, pt_to_points(merged["spacing"]["sectionGap"])))
    return story


# Maps section keys to their render functions
_SECTION_RENDERERS: dict[str, Any] = {
    "summary": lambda content, label, styles, merged, aw: _render_summary(content, label, styles, merged),
    "experience": lambda content, label, styles, merged, aw: _render_experience(content, label, styles, merged, aw),
    "education": lambda content, label, styles, merged, aw: _render_education(content, label, styles, merged, aw),
    "skills": lambda content, label, styles, merged, aw: _render_skills(content, label, styles, merged),
    "certifications": lambda content, label, styles, merged, aw: _render_certifications(content, label, styles, merged, aw),
    "projects": lambda content, label, styles, merged, aw: _render_projects(content, label, styles, merged),
}


def generate_pdf(
    content: dict,
    template_id: str,
    customization: dict | None,
    section_order: list[str],
    section_meta: dict | None,
    page_size: str = "letter",
) -> BytesIO:
    """Generate a PDF document from CV content.

    Returns a BytesIO object containing the PDF data.
    """
    config = get_template(template_id)
    merged = merge_customization(config, customization)

    # Resolve fonts
    body_font = resolve_font(merged["typography"]["fontFamily"])
    heading_font = resolve_font(merged["typography"]["headingFontFamily"])

    # Build styles
    styles = _build_styles(merged, body_font, heading_font)

    # Page setup
    ps = PAGE_SIZES.get(page_size.lower(), letter)
    spacing = merged["spacing"]
    margin_top = pt_to_points(spacing["marginTop"])
    margin_bottom = pt_to_points(spacing["marginBottom"])
    margin_left = pt_to_points(spacing["marginLeft"])
    margin_right = pt_to_points(spacing["marginRight"])

    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=ps,
        topMargin=margin_top,
        bottomMargin=margin_bottom,
        leftMargin=margin_left,
        rightMargin=margin_right,
    )

    available_width = ps[0] - margin_left - margin_right

    # Build story
    story: list = []

    # Header (personal details) is always first
    story.extend(_render_header(content, styles, merged))

    # Render sections in order, skipping hidden ones and personal_details
    for section_key in section_order:
        if section_key == "personal_details":
            continue

        # Check if hidden
        if section_meta and section_key in section_meta:
            if section_meta[section_key].get("hidden"):
                continue

        renderer = _SECTION_RENDERERS.get(section_key)
        if renderer:
            label = _get_section_label(section_key, section_meta)
            story.extend(renderer(content, label, styles, merged, available_width))

    doc.build(story)
    buf.seek(0)
    return buf
