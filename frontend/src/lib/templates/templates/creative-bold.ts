import type { TemplateConfig } from "../template-types";

export const creativeBold: TemplateConfig = {
  meta: {
    id: "creative-bold",
    name: "Creative Bold",
    description:
      "A striking template with bold indigo accents. Makes a statement while staying ATS-friendly.",
    category: "creative",
    thumbnail:
      "linear-gradient(135deg, #4338ca 0%, #6366f1 45%, #eef2ff 45%, #ffffff 100%)",
    tier: "free",
  },
  typography: {
    fontFamily: "Verdana, Geneva, sans-serif",
    headingFontFamily: "Verdana, Geneva, sans-serif",
    baseFontSize: "10.5pt",
    lineHeight: "1.4",
    headingSize: "16pt",
    subheadingSize: "12pt",
    bodySize: "10.5pt",
    smallSize: "9pt",
  },
  spacing: {
    marginTop: "44px",
    marginBottom: "44px",
    marginLeft: "52px",
    marginRight: "52px",
    sectionGap: "18px",
    itemGap: "12px",
    lineGap: "4px",
  },
  colors: {
    primary: "#4338ca",
    text: "#1e1b4b",
    secondary: "#6b7280",
    background: "#ffffff",
    divider: "#4338ca",
  },
  layout: {
    headerAlignment: "left",
    sectionDivider: "thick-line",
    bulletStyle: "disc",
    datePosition: "right",
    nameSize: "24pt",
    showSectionIcons: false,
  },
};
