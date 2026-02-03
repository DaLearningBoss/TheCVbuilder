"""Python-side template definitions mirroring frontend TypeScript templates."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class TemplateMeta:
    id: str
    name: str
    description: str
    category: str  # "corporate" | "technical" | "creative" | "executive"


@dataclass(frozen=True)
class TemplateTypography:
    fontFamily: str
    headingFontFamily: str
    baseFontSize: str
    lineHeight: str
    headingSize: str
    subheadingSize: str
    bodySize: str
    smallSize: str


@dataclass(frozen=True)
class TemplateSpacing:
    marginTop: str
    marginBottom: str
    marginLeft: str
    marginRight: str
    sectionGap: str
    itemGap: str
    lineGap: str


@dataclass(frozen=True)
class TemplateColors:
    primary: str
    text: str
    secondary: str
    background: str
    divider: str


@dataclass(frozen=True)
class TemplateLayout:
    headerAlignment: str  # "left" | "center"
    sectionDivider: str  # "line" | "thick-line" | "double-line" | "none" | "dots"
    bulletStyle: str  # "disc" | "dash" | "square" | "none"
    datePosition: str  # "right" | "below"
    nameSize: str
    showSectionIcons: bool = False


@dataclass(frozen=True)
class TemplateConfig:
    meta: TemplateMeta
    typography: TemplateTypography
    spacing: TemplateSpacing
    colors: TemplateColors
    layout: TemplateLayout


# ---------- 8 Template Definitions ----------

TEMPLATES: dict[str, TemplateConfig] = {
    "corporate-classic": TemplateConfig(
        meta=TemplateMeta(
            id="corporate-classic",
            name="Corporate Classic",
            description="A clean, conservative template perfect for traditional industries.",
            category="corporate",
        ),
        typography=TemplateTypography(
            fontFamily="Arial, Helvetica, sans-serif",
            headingFontFamily="Arial, Helvetica, sans-serif",
            baseFontSize="11pt",
            lineHeight="1.4",
            headingSize="16pt",
            subheadingSize="12pt",
            bodySize="11pt",
            smallSize="9pt",
        ),
        spacing=TemplateSpacing(
            marginTop="48px",
            marginBottom="48px",
            marginLeft="56px",
            marginRight="56px",
            sectionGap="20px",
            itemGap="12px",
            lineGap="4px",
        ),
        colors=TemplateColors(
            primary="#1a365d",
            text="#1a202c",
            secondary="#4a5568",
            background="#ffffff",
            divider="#1a365d",
        ),
        layout=TemplateLayout(
            headerAlignment="left",
            sectionDivider="line",
            bulletStyle="disc",
            datePosition="right",
            nameSize="24pt",
        ),
    ),
    "corporate-executive": TemplateConfig(
        meta=TemplateMeta(
            id="corporate-executive",
            name="Corporate Executive",
            description="A refined corporate template with Georgia headings and center-aligned header.",
            category="corporate",
        ),
        typography=TemplateTypography(
            fontFamily="Calibri, 'Gill Sans', sans-serif",
            headingFontFamily="Georgia, Cambria, serif",
            baseFontSize="11pt",
            lineHeight="1.45",
            headingSize="17pt",
            subheadingSize="12pt",
            bodySize="11pt",
            smallSize="9pt",
        ),
        spacing=TemplateSpacing(
            marginTop="56px",
            marginBottom="56px",
            marginLeft="64px",
            marginRight="64px",
            sectionGap="22px",
            itemGap="14px",
            lineGap="4px",
        ),
        colors=TemplateColors(
            primary="#2d3748",
            text="#1a202c",
            secondary="#718096",
            background="#ffffff",
            divider="#2d3748",
        ),
        layout=TemplateLayout(
            headerAlignment="center",
            sectionDivider="thick-line",
            bulletStyle="disc",
            datePosition="right",
            nameSize="26pt",
        ),
    ),
    "technical-modern": TemplateConfig(
        meta=TemplateMeta(
            id="technical-modern",
            name="Technical Modern",
            description="A sleek, minimal template for tech professionals.",
            category="technical",
        ),
        typography=TemplateTypography(
            fontFamily="Helvetica, Arial, sans-serif",
            headingFontFamily="Helvetica, Arial, sans-serif",
            baseFontSize="10.5pt",
            lineHeight="1.35",
            headingSize="15pt",
            subheadingSize="11.5pt",
            bodySize="10.5pt",
            smallSize="9pt",
        ),
        spacing=TemplateSpacing(
            marginTop="40px",
            marginBottom="40px",
            marginLeft="48px",
            marginRight="48px",
            sectionGap="16px",
            itemGap="10px",
            lineGap="3px",
        ),
        colors=TemplateColors(
            primary="#0d9488",
            text="#0f172a",
            secondary="#64748b",
            background="#ffffff",
            divider="#0d9488",
        ),
        layout=TemplateLayout(
            headerAlignment="left",
            sectionDivider="none",
            bulletStyle="dash",
            datePosition="right",
            nameSize="22pt",
        ),
    ),
    "technical-minimal": TemplateConfig(
        meta=TemplateMeta(
            id="technical-minimal",
            name="Technical Minimal",
            description="A compact, information-dense template for engineers.",
            category="technical",
        ),
        typography=TemplateTypography(
            fontFamily="Calibri, 'Gill Sans', sans-serif",
            headingFontFamily="Calibri, 'Gill Sans', sans-serif",
            baseFontSize="10.5pt",
            lineHeight="1.35",
            headingSize="14pt",
            subheadingSize="11pt",
            bodySize="10.5pt",
            smallSize="8.5pt",
        ),
        spacing=TemplateSpacing(
            marginTop="36px",
            marginBottom="36px",
            marginLeft="44px",
            marginRight="44px",
            sectionGap="14px",
            itemGap="8px",
            lineGap="3px",
        ),
        colors=TemplateColors(
            primary="#475569",
            text="#0f172a",
            secondary="#64748b",
            background="#ffffff",
            divider="#94a3b8",
        ),
        layout=TemplateLayout(
            headerAlignment="left",
            sectionDivider="dots",
            bulletStyle="square",
            datePosition="right",
            nameSize="20pt",
        ),
    ),
    "creative-bold": TemplateConfig(
        meta=TemplateMeta(
            id="creative-bold",
            name="Creative Bold",
            description="A striking template with bold indigo accents.",
            category="creative",
        ),
        typography=TemplateTypography(
            fontFamily="Verdana, Geneva, sans-serif",
            headingFontFamily="Verdana, Geneva, sans-serif",
            baseFontSize="10.5pt",
            lineHeight="1.4",
            headingSize="16pt",
            subheadingSize="12pt",
            bodySize="10.5pt",
            smallSize="9pt",
        ),
        spacing=TemplateSpacing(
            marginTop="44px",
            marginBottom="44px",
            marginLeft="52px",
            marginRight="52px",
            sectionGap="18px",
            itemGap="12px",
            lineGap="4px",
        ),
        colors=TemplateColors(
            primary="#4338ca",
            text="#1e1b4b",
            secondary="#6b7280",
            background="#ffffff",
            divider="#4338ca",
        ),
        layout=TemplateLayout(
            headerAlignment="left",
            sectionDivider="thick-line",
            bulletStyle="disc",
            datePosition="right",
            nameSize="24pt",
        ),
    ),
    "creative-elegant": TemplateConfig(
        meta=TemplateMeta(
            id="creative-elegant",
            name="Creative Elegant",
            description="A sophisticated template with Garamond typography and rose accents.",
            category="creative",
        ),
        typography=TemplateTypography(
            fontFamily="Garamond, 'Times New Roman', serif",
            headingFontFamily="Garamond, 'Times New Roman', serif",
            baseFontSize="11.5pt",
            lineHeight="1.5",
            headingSize="17pt",
            subheadingSize="12.5pt",
            bodySize="11.5pt",
            smallSize="9.5pt",
        ),
        spacing=TemplateSpacing(
            marginTop="52px",
            marginBottom="52px",
            marginLeft="60px",
            marginRight="60px",
            sectionGap="22px",
            itemGap="14px",
            lineGap="5px",
        ),
        colors=TemplateColors(
            primary="#be185d",
            text="#1c1917",
            secondary="#78716c",
            background="#ffffff",
            divider="#be185d",
        ),
        layout=TemplateLayout(
            headerAlignment="center",
            sectionDivider="double-line",
            bulletStyle="disc",
            datePosition="below",
            nameSize="26pt",
        ),
    ),
    "executive-serif": TemplateConfig(
        meta=TemplateMeta(
            id="executive-serif",
            name="Executive Serif",
            description="A distinguished serif template with Cambria headings and warm gold accents.",
            category="executive",
        ),
        typography=TemplateTypography(
            fontFamily="'Times New Roman', Times, serif",
            headingFontFamily="Cambria, Georgia, serif",
            baseFontSize="11pt",
            lineHeight="1.45",
            headingSize="17pt",
            subheadingSize="12pt",
            bodySize="11pt",
            smallSize="9pt",
        ),
        spacing=TemplateSpacing(
            marginTop="56px",
            marginBottom="56px",
            marginLeft="64px",
            marginRight="64px",
            sectionGap="22px",
            itemGap="14px",
            lineGap="4px",
        ),
        colors=TemplateColors(
            primary="#92400e",
            text="#1c1917",
            secondary="#78716c",
            background="#ffffff",
            divider="#92400e",
        ),
        layout=TemplateLayout(
            headerAlignment="center",
            sectionDivider="line",
            bulletStyle="disc",
            datePosition="right",
            nameSize="26pt",
        ),
    ),
    "executive-premium": TemplateConfig(
        meta=TemplateMeta(
            id="executive-premium",
            name="Executive Premium",
            description="A premium template with generous spacing and deep navy accents.",
            category="executive",
        ),
        typography=TemplateTypography(
            fontFamily="Georgia, Cambria, serif",
            headingFontFamily="Georgia, Cambria, serif",
            baseFontSize="11.5pt",
            lineHeight="1.5",
            headingSize="18pt",
            subheadingSize="13pt",
            bodySize="11.5pt",
            smallSize="9.5pt",
        ),
        spacing=TemplateSpacing(
            marginTop="60px",
            marginBottom="60px",
            marginLeft="72px",
            marginRight="72px",
            sectionGap="24px",
            itemGap="16px",
            lineGap="5px",
        ),
        colors=TemplateColors(
            primary="#1e293b",
            text="#0f172a",
            secondary="#64748b",
            background="#ffffff",
            divider="#1e293b",
        ),
        layout=TemplateLayout(
            headerAlignment="left",
            sectionDivider="thick-line",
            bulletStyle="disc",
            datePosition="right",
            nameSize="28pt",
        ),
    ),
}

DEFAULT_TEMPLATE_ID = "corporate-classic"

# Template tier configuration
# Free users get 4 templates (one per category)
FREE_TEMPLATES = frozenset({
    "corporate-classic",   # Corporate category free option
    "technical-modern",    # Technical category free option
    "creative-bold",       # Creative category free option
    "executive-serif",     # Executive category free option
})


def is_template_free(template_id: str) -> bool:
    """Check if a template is available to free users."""
    return template_id in FREE_TEMPLATES


def is_template_pro(template_id: str) -> bool:
    """Check if a template requires Pro subscription."""
    return template_id in TEMPLATES and template_id not in FREE_TEMPLATES


def get_template(template_id: str) -> TemplateConfig:
    """Look up a template by ID, falling back to corporate-classic."""
    return TEMPLATES.get(template_id, TEMPLATES[DEFAULT_TEMPLATE_ID])


def merge_customization(
    config: TemplateConfig,
    customization: dict | None,
) -> dict:
    """Apply user customization overrides to a template config.

    Returns a dict with keys: typography, spacing, colors, layout
    matching the MergedStyles structure from frontend.
    """
    from dataclasses import asdict

    typo = asdict(config.typography)
    spacing = asdict(config.spacing)
    colors = asdict(config.colors)
    layout = asdict(config.layout)

    if not customization:
        return {
            "typography": typo,
            "spacing": spacing,
            "colors": colors,
            "layout": layout,
        }

    # Typography overrides
    if customization.get("fontFamily"):
        typo["fontFamily"] = customization["fontFamily"]
    if customization.get("headingFontFamily"):
        typo["headingFontFamily"] = customization["headingFontFamily"]
    if customization.get("baseFontSize"):
        typo["baseFontSize"] = customization["baseFontSize"]
        typo["bodySize"] = customization["baseFontSize"]

    # Spacing overrides
    for key in ("marginTop", "marginBottom", "marginLeft", "marginRight", "sectionGap"):
        if customization.get(key):
            spacing[key] = customization[key]

    # Color overrides
    if customization.get("accentColor"):
        colors["primary"] = customization["accentColor"]
        colors["divider"] = customization["accentColor"]

    return {
        "typography": typo,
        "spacing": spacing,
        "colors": colors,
        "layout": layout,
    }
