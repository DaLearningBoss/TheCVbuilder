import type { TemplateConfig } from "../template-types";

export const corporateClassic: TemplateConfig = {
  meta: {
    id: "corporate-classic",
    name: "Corporate Classic",
    description:
      "A clean, conservative template perfect for traditional industries. Safe choice for any application.",
    category: "corporate",
    thumbnail:
      "linear-gradient(135deg, #1a365d 0%, #2a4a7f 50%, #e2e8f0 50%, #f7fafc 100%)",
    tier: "free",
  },
  typography: {
    fontFamily: "Arial, Helvetica, sans-serif",
    headingFontFamily: "Arial, Helvetica, sans-serif",
    baseFontSize: "11pt",
    lineHeight: "1.4",
    headingSize: "16pt",
    subheadingSize: "12pt",
    bodySize: "11pt",
    smallSize: "9pt",
  },
  spacing: {
    marginTop: "48px",
    marginBottom: "48px",
    marginLeft: "56px",
    marginRight: "56px",
    sectionGap: "20px",
    itemGap: "12px",
    lineGap: "4px",
  },
  colors: {
    primary: "#1a365d",
    text: "#1a202c",
    secondary: "#4a5568",
    background: "#ffffff",
    divider: "#1a365d",
  },
  layout: {
    headerAlignment: "left",
    sectionDivider: "line",
    bulletStyle: "disc",
    datePosition: "right",
    nameSize: "24pt",
    showSectionIcons: false,
  },
};
