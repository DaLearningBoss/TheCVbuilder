import type { TemplateConfig } from "../template-types";

export const technicalModern: TemplateConfig = {
  meta: {
    id: "technical-modern",
    name: "Technical Modern",
    description:
      "A sleek, minimal template for tech professionals. Clean lines with teal accents and tight spacing.",
    category: "technical",
    thumbnail:
      "linear-gradient(135deg, #0d9488 0%, #14b8a6 35%, #f0fdfa 35%, #ffffff 100%)",
    tier: "free",
  },
  typography: {
    fontFamily: "Helvetica, Arial, sans-serif",
    headingFontFamily: "Helvetica, Arial, sans-serif",
    baseFontSize: "10.5pt",
    lineHeight: "1.35",
    headingSize: "15pt",
    subheadingSize: "11.5pt",
    bodySize: "10.5pt",
    smallSize: "9pt",
  },
  spacing: {
    marginTop: "40px",
    marginBottom: "40px",
    marginLeft: "48px",
    marginRight: "48px",
    sectionGap: "16px",
    itemGap: "10px",
    lineGap: "3px",
  },
  colors: {
    primary: "#0d9488",
    text: "#0f172a",
    secondary: "#64748b",
    background: "#ffffff",
    divider: "#0d9488",
  },
  layout: {
    headerAlignment: "left",
    sectionDivider: "none",
    bulletStyle: "dash",
    datePosition: "right",
    nameSize: "22pt",
    showSectionIcons: false,
  },
};
