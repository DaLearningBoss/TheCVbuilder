"""DOCX generation service using python-docx."""

from __future__ import annotations

import re
from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Emu, Inches, Pt, RGBColor
from docx.text.paragraph import Paragraph

from app.services.font_registry import pt_to_points
from app.services.templates import get_template, merge_customization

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

# Page dimensions in EMU (English Metric Units)
PAGE_SIZES = {
    "letter": (Inches(8.5), Inches(11)),
    "a4": (Cm(21.0), Cm(29.7)),
}


def _hex_to_rgb(hex_str: str) -> RGBColor:
    """Convert hex color to python-docx RGBColor."""
    hex_str = hex_str.lstrip("#")
    return RGBColor(int(hex_str[0:2], 16), int(hex_str[2:4], 16), int(hex_str[4:6], 16))


def _extract_font_name(css_font_family: str) -> str:
    """Extract the primary font name from a CSS font-family string.

    DOCX references fonts by name (not embedded), so we just need the first font.
    """
    parts = [re.sub(r"['\"]", "", p).strip() for p in css_font_family.split(",")]
    return parts[0] if parts else "Arial"


def _get_section_label(key: str, section_meta: dict | None) -> str:
    """Get display label for a section, respecting custom labels."""
    if section_meta and key in section_meta:
        custom = section_meta[key].get("customLabel")
        if custom:
            return custom
    return SECTION_LABELS.get(key, key.replace("_", " ").title())


def _pt(css_size: str) -> Pt:
    """Convert CSS size string to python-docx Pt."""
    return Pt(pt_to_points(css_size))


def _add_paragraph_border_bottom(
    para: Paragraph,
    color_hex: str,
    style: str = "single",
    size: int = 6,
    space: int = 1,
) -> None:
    """Add a bottom border to a paragraph using XML manipulation."""
    pPr = para._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), style)
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), str(space))
    bottom.set(qn("w:color"), color_hex.lstrip("#"))
    pBdr.append(bottom)
    pPr.append(pBdr)


def _add_divider(doc: Document, merged: dict) -> None:
    """Add a section divider paragraph."""
    divider_type = merged["layout"]["sectionDivider"]
    color_hex = merged["colors"]["divider"]

    if divider_type == "none":
        return

    para = doc.add_paragraph()
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = Pt(0)

    if divider_type == "line":
        _add_paragraph_border_bottom(para, color_hex, style="single", size=6)
    elif divider_type == "thick-line":
        _add_paragraph_border_bottom(para, color_hex, style="single", size=18)
    elif divider_type == "double-line":
        _add_paragraph_border_bottom(para, color_hex, style="double", size=6)
    elif divider_type == "dots":
        _add_paragraph_border_bottom(para, color_hex, style="dotted", size=6)


def _set_paragraph_font(para: Paragraph, font_name: str, size: Pt, color: RGBColor, bold: bool = False) -> None:
    """Set font properties for all runs in a paragraph."""
    for run in para.runs:
        run.font.name = font_name
        run.font.size = size
        run.font.color.rgb = color
        run.font.bold = bold


def _add_right_tab_stop(para: Paragraph, position: int) -> None:
    """Add a right-aligned tab stop to a paragraph."""
    pPr = para._p.get_or_add_pPr()
    tabs = OxmlElement("w:tabs")
    tab = OxmlElement("w:tab")
    tab.set(qn("w:val"), "right")
    tab.set(qn("w:pos"), str(position))
    tab.set(qn("w:leader"), "none")
    tabs.append(tab)
    pPr.append(tabs)


def _render_header(
    doc: Document,
    content: dict,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render personal details header."""
    personal = content.get("personal_details", {})
    if not personal:
        return

    alignment = (
        WD_ALIGN_PARAGRAPH.CENTER
        if merged["layout"]["headerAlignment"] == "center"
        else WD_ALIGN_PARAGRAPH.LEFT
    )

    name = personal.get("full_name", "")
    if name:
        para = doc.add_paragraph()
        para.alignment = alignment
        para.paragraph_format.space_before = Pt(0)
        para.paragraph_format.space_after = _pt(merged["spacing"]["lineGap"])
        run = para.add_run(name)
        run.font.name = heading_font
        run.font.size = _pt(merged["layout"]["nameSize"])
        run.font.color.rgb = _hex_to_rgb(merged["colors"]["text"])
        run.font.bold = True

    contact_parts: list[str] = []
    for field in ("email", "phone", "location", "linkedin", "website"):
        val = personal.get(field)
        if val:
            contact_parts.append(val)

    if contact_parts:
        para = doc.add_paragraph()
        para.alignment = alignment
        para.paragraph_format.space_before = Pt(0)
        para.paragraph_format.space_after = _pt(merged["spacing"]["sectionGap"])
        run = para.add_run("  |  ".join(contact_parts))
        run.font.name = body_font
        run.font.size = _pt(merged["typography"]["smallSize"])
        run.font.color.rgb = _hex_to_rgb(merged["colors"]["secondary"])


def _render_section_heading(
    doc: Document,
    label: str,
    merged: dict,
    heading_font: str,
) -> None:
    """Render a section heading."""
    para = doc.add_paragraph()
    para.paragraph_format.space_before = _pt(merged["spacing"]["lineGap"])
    para.paragraph_format.space_after = _pt(merged["spacing"]["lineGap"])
    run = para.add_run(label.upper())
    run.font.name = heading_font
    run.font.size = _pt(merged["typography"]["headingSize"])
    run.font.color.rgb = _hex_to_rgb(merged["colors"]["primary"])
    run.font.bold = True


def _render_summary(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render summary section."""
    summary = content.get("summary", {})
    text = summary.get("text", "")
    if not text:
        return

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    para = doc.add_paragraph()
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = _pt(merged["spacing"]["sectionGap"])
    run = para.add_run(text)
    run.font.name = body_font
    run.font.size = _pt(merged["typography"]["bodySize"])
    run.font.color.rgb = _hex_to_rgb(merged["colors"]["text"])


def _format_date_range(entry: dict) -> str:
    """Format start/end dates."""
    if entry.get("current"):
        start = entry.get("start_date", "")
        return f"{start} - Present" if start else "Present"
    start = entry.get("start_date", "")
    end = entry.get("end_date", "")
    if start or end:
        return f"{start} - {end}"
    return ""


def _add_title_with_date(
    doc: Document,
    title_text: str,
    date_text: str,
    merged: dict,
    body_font: str,
    available_width_twips: int,
    bold: bool = True,
) -> None:
    """Add a title line, optionally with date on the right or below."""
    date_position = merged["layout"]["datePosition"]
    text_color = _hex_to_rgb(merged["colors"]["text"])
    secondary_color = _hex_to_rgb(merged["colors"]["secondary"])

    if date_position == "right" and date_text:
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(0)
        para.paragraph_format.space_after = Pt(0)
        _add_right_tab_stop(para, available_width_twips)

        if title_text:
            run = para.add_run(title_text)
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["subheadingSize"])
            run.font.color.rgb = text_color
            run.font.bold = bold

        run = para.add_run("\t")
        run = para.add_run(date_text)
        run.font.name = body_font
        run.font.size = _pt(merged["typography"]["smallSize"])
        run.font.color.rgb = secondary_color
    else:
        if title_text:
            para = doc.add_paragraph()
            para.paragraph_format.space_before = Pt(0)
            para.paragraph_format.space_after = Pt(0)
            run = para.add_run(title_text)
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["subheadingSize"])
            run.font.color.rgb = text_color
            run.font.bold = bold

        if date_text:
            para = doc.add_paragraph()
            para.paragraph_format.space_before = _pt(merged["spacing"]["lineGap"])
            para.paragraph_format.space_after = Pt(0)
            run = para.add_run(date_text)
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["smallSize"])
            run.font.color.rgb = secondary_color


def _add_bullets(
    doc: Document,
    bullets: list[str],
    bullet_char: str,
    merged: dict,
    body_font: str,
) -> None:
    """Add bullet items using manual bullet characters with hanging indent."""
    if not bullets:
        return

    text_color = _hex_to_rgb(merged["colors"]["text"])
    line_gap = _pt(merged["spacing"]["lineGap"])

    for bullet_text in bullets:
        if not bullet_text:
            continue
        para = doc.add_paragraph()
        para.paragraph_format.space_before = line_gap
        para.paragraph_format.space_after = Pt(0)

        if bullet_char:
            # Hanging indent: left_indent = 0.25in, first_line_indent = -0.15in
            para.paragraph_format.left_indent = Inches(0.25)
            para.paragraph_format.first_line_indent = Inches(-0.15)
            text = f"{bullet_char}  {bullet_text}"
        else:
            text = bullet_text

        run = para.add_run(text)
        run.font.name = body_font
        run.font.size = _pt(merged["typography"]["bodySize"])
        run.font.color.rgb = text_color


def _render_experience(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render experience section."""
    entries = content.get("experience", [])
    if not entries:
        return

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    secondary_color = _hex_to_rgb(merged["colors"]["secondary"])

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    for entry in entries:
        # Spacer for item gap
        spacer = doc.add_paragraph()
        spacer.paragraph_format.space_before = _pt(merged["spacing"]["itemGap"])
        spacer.paragraph_format.space_after = Pt(0)
        spacer.paragraph_format.line_spacing = Pt(1)

        # Title | Company line
        parts: list[str] = []
        if entry.get("title"):
            parts.append(entry["title"])
        if entry.get("company"):
            if parts:
                parts.append(f"  |  {entry['company']}")
            else:
                parts.append(entry["company"])
        title_text = "".join(parts)
        date_str = _format_date_range(entry)
        _add_title_with_date(doc, title_text, date_str, merged, body_font, available_width_twips)

        # Location
        if entry.get("location"):
            para = doc.add_paragraph()
            para.paragraph_format.space_before = Pt(0)
            para.paragraph_format.space_after = Pt(0)
            run = para.add_run(entry["location"])
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["smallSize"])
            run.font.color.rgb = secondary_color

        # Bullets
        _add_bullets(doc, entry.get("bullets", []), bullet_char, merged, body_font)


def _render_education(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render education section."""
    entries = content.get("education", [])
    if not entries:
        return

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    text_color = _hex_to_rgb(merged["colors"]["text"])

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    for entry in entries:
        # Spacer
        spacer = doc.add_paragraph()
        spacer.paragraph_format.space_before = _pt(merged["spacing"]["itemGap"])
        spacer.paragraph_format.space_after = Pt(0)
        spacer.paragraph_format.line_spacing = Pt(1)

        inst = entry.get("institution", "")
        date_str = _format_date_range(entry)
        _add_title_with_date(doc, inst, date_str, merged, body_font, available_width_twips)

        # Degree line
        degree_parts = [entry.get("degree", ""), entry.get("field", "")]
        degree_line = " in ".join(p for p in degree_parts if p)
        if degree_line:
            para = doc.add_paragraph()
            para.paragraph_format.space_before = _pt(merged["spacing"]["lineGap"])
            para.paragraph_format.space_after = Pt(0)
            run = para.add_run(degree_line)
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["bodySize"])
            run.font.color.rgb = text_color

        # Bullets
        _add_bullets(doc, entry.get("bullets", []), bullet_char, merged, body_font)


def _render_skills(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render skills section."""
    skills = content.get("skills", {})
    items = skills.get("items", [])
    if not items:
        return

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    para = doc.add_paragraph()
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = _pt(merged["spacing"]["sectionGap"])
    run = para.add_run(", ".join(items))
    run.font.name = body_font
    run.font.size = _pt(merged["typography"]["bodySize"])
    run.font.color.rgb = _hex_to_rgb(merged["colors"]["text"])


def _render_certifications(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render certifications section."""
    entries = content.get("certifications", [])
    if not entries:
        return

    text_color = _hex_to_rgb(merged["colors"]["text"])
    secondary_color = _hex_to_rgb(merged["colors"]["secondary"])

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    for entry in entries:
        # Spacer
        spacer = doc.add_paragraph()
        spacer.paragraph_format.space_before = _pt(merged["spacing"]["itemGap"])
        spacer.paragraph_format.space_after = Pt(0)
        spacer.paragraph_format.line_spacing = Pt(1)

        name = entry.get("name", "")
        date_str = entry.get("date", "")

        if date_str and merged["layout"]["datePosition"] == "right":
            para = doc.add_paragraph()
            para.paragraph_format.space_before = Pt(0)
            para.paragraph_format.space_after = Pt(0)
            _add_right_tab_stop(para, available_width_twips)

            if name:
                run = para.add_run(name)
                run.font.name = body_font
                run.font.size = _pt(merged["typography"]["subheadingSize"])
                run.font.color.rgb = text_color
                run.font.bold = True

            if entry.get("issuer"):
                run = para.add_run(f"  {entry['issuer']}")
                run.font.name = body_font
                run.font.size = _pt(merged["typography"]["bodySize"])
                run.font.color.rgb = secondary_color

            run = para.add_run("\t")
            run = para.add_run(date_str)
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["smallSize"])
            run.font.color.rgb = secondary_color
        else:
            para = doc.add_paragraph()
            para.paragraph_format.space_before = Pt(0)
            para.paragraph_format.space_after = Pt(0)
            if name:
                run = para.add_run(name)
                run.font.name = body_font
                run.font.size = _pt(merged["typography"]["subheadingSize"])
                run.font.color.rgb = text_color
                run.font.bold = True
            if entry.get("issuer"):
                run = para.add_run(f"  {entry['issuer']}")
                run.font.name = body_font
                run.font.size = _pt(merged["typography"]["bodySize"])
                run.font.color.rgb = secondary_color


def _render_projects(
    doc: Document,
    content: dict,
    label: str,
    merged: dict,
    body_font: str,
    heading_font: str,
    available_width_twips: int,
) -> None:
    """Render projects section."""
    entries = content.get("projects", [])
    if not entries:
        return

    bullet_char = BULLET_CHARS.get(merged["layout"]["bulletStyle"], "\u2022")
    text_color = _hex_to_rgb(merged["colors"]["text"])
    secondary_color = _hex_to_rgb(merged["colors"]["secondary"])

    _add_divider(doc, merged)
    _render_section_heading(doc, label, merged, heading_font)

    for entry in entries:
        # Spacer
        spacer = doc.add_paragraph()
        spacer.paragraph_format.space_before = _pt(merged["spacing"]["itemGap"])
        spacer.paragraph_format.space_after = Pt(0)
        spacer.paragraph_format.line_spacing = Pt(1)

        # Name + URL
        para = doc.add_paragraph()
        para.paragraph_format.space_before = Pt(0)
        para.paragraph_format.space_after = Pt(0)
        if entry.get("name"):
            run = para.add_run(entry["name"])
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["subheadingSize"])
            run.font.color.rgb = text_color
            run.font.bold = True
        if entry.get("url"):
            run = para.add_run(f"  {entry['url']}")
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["smallSize"])
            run.font.color.rgb = secondary_color

        # Description
        if entry.get("description"):
            para = doc.add_paragraph()
            para.paragraph_format.space_before = _pt(merged["spacing"]["lineGap"])
            para.paragraph_format.space_after = Pt(0)
            run = para.add_run(entry["description"])
            run.font.name = body_font
            run.font.size = _pt(merged["typography"]["bodySize"])
            run.font.color.rgb = text_color

        # Bullets
        _add_bullets(doc, entry.get("bullets", []), bullet_char, merged, body_font)


# Section renderer dispatch
_SECTION_RENDERERS: dict[str, Any] = {
    "summary": _render_summary,
    "experience": _render_experience,
    "education": _render_education,
    "skills": _render_skills,
    "certifications": _render_certifications,
    "projects": _render_projects,
}


def generate_docx(
    content: dict,
    template_id: str,
    customization: dict | None,
    section_order: list[str],
    section_meta: dict | None,
    page_size: str = "letter",
) -> BytesIO:
    """Generate a DOCX document from CV content.

    Returns a BytesIO object containing the DOCX data.
    """
    config = get_template(template_id)
    merged = merge_customization(config, customization)

    # Resolve font names (DOCX references by name, doesn't embed)
    body_font = _extract_font_name(merged["typography"]["fontFamily"])
    heading_font = _extract_font_name(merged["typography"]["headingFontFamily"])

    doc = Document()

    # Page setup
    section = doc.sections[0]
    ps = PAGE_SIZES.get(page_size.lower(), PAGE_SIZES["letter"])
    section.page_width = ps[0]
    section.page_height = ps[1]
    section.orientation = WD_ORIENT.PORTRAIT

    spacing = merged["spacing"]
    section.top_margin = Pt(pt_to_points(spacing["marginTop"]))
    section.bottom_margin = Pt(pt_to_points(spacing["marginBottom"]))
    section.left_margin = Pt(pt_to_points(spacing["marginLeft"]))
    section.right_margin = Pt(pt_to_points(spacing["marginRight"]))

    # Available width in twips (1 twip = 1/20 pt) for right tab stops
    avail_emu = section.page_width - section.left_margin - section.right_margin
    available_width_twips = int(avail_emu / Emu(12700) * 20)  # EMU to twips

    # Set default paragraph spacing to 0
    style = doc.styles["Normal"]
    style.paragraph_format.space_before = Pt(0)
    style.paragraph_format.space_after = Pt(0)

    # Render header (personal details)
    _render_header(doc, content, merged, body_font, heading_font, available_width_twips)

    # Render sections in order, skipping hidden ones and personal_details
    for section_key in section_order:
        if section_key == "personal_details":
            continue

        if section_meta and section_key in section_meta:
            if section_meta[section_key].get("hidden"):
                continue

        renderer = _SECTION_RENDERERS.get(section_key)
        if renderer:
            label = _get_section_label(section_key, section_meta)
            renderer(doc, content, label, merged, body_font, heading_font, available_width_twips)

    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf
