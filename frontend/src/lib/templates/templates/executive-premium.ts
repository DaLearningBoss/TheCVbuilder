import type { TemplateConfig } from "../template-types";

export const executivePremium: TemplateConfig = {
  meta: {
    id: "executive-premium",
    name: "Executive Premium",
    description:
      "A premium template with generous spacing and deep navy accents. For C-suite and director-level resumes.",
    category: "executive",
    thumbnail:
      "linear-gradient(135deg, #1e293b 0%, #334155 45%, #f1f5f9 45%, #ffffff 100%)",
    tier: "pro",
  },
  typography: {
    fontFamily: "Georgia, Cambria, serif",
    headingFontFamily: "Georgia, Cambria, serif",
    baseFontSize: "11.5pt",
    lineHeight: "1.5",
    headingSize: "18pt",
    subheadingSize: "13pt",
    bodySize: "11.5pt",
    smallSize: "9.5pt",
  },
  spacing: {
    marginTop: "60px",
    marginBottom: "60px",
    marginLeft: "72px",
    marginRight: "72px",
    sectionGap: "24px",
    itemGap: "16px",
    lineGap: "5px",
  },
  colors: {
    primary: "#1e293b",
    text: "#0f172a",
    secondary: "#64748b",
    background: "#ffffff",
    divider: "#1e293b",
  },
  layout: {
    headerAlignment: "left",
    sectionDivider: "thick-line",
    bulletStyle: "disc",
    datePosition: "right",
    nameSize: "28pt",
    showSectionIcons: false,
  },
};
