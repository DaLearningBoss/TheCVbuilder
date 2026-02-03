import type { TemplateConfig } from "../template-types";

export const corporateExecutive: TemplateConfig = {
  meta: {
    id: "corporate-executive",
    name: "Corporate Executive",
    description:
      "A refined corporate template with Georgia headings and center-aligned header. Ideal for senior roles.",
    category: "corporate",
    thumbnail:
      "linear-gradient(135deg, #2d3748 0%, #4a5568 40%, #edf2f7 40%, #f7fafc 100%)",
    tier: "pro",
  },
  typography: {
    fontFamily: "Calibri, 'Gill Sans', sans-serif",
    headingFontFamily: "Georgia, Cambria, serif",
    baseFontSize: "11pt",
    lineHeight: "1.45",
    headingSize: "17pt",
    subheadingSize: "12pt",
    bodySize: "11pt",
    smallSize: "9pt",
  },
  spacing: {
    marginTop: "56px",
    marginBottom: "56px",
    marginLeft: "64px",
    marginRight: "64px",
    sectionGap: "22px",
    itemGap: "14px",
    lineGap: "4px",
  },
  colors: {
    primary: "#2d3748",
    text: "#1a202c",
    secondary: "#718096",
    background: "#ffffff",
    divider: "#2d3748",
  },
  layout: {
    headerAlignment: "center",
    sectionDivider: "thick-line",
    bulletStyle: "disc",
    datePosition: "right",
    nameSize: "26pt",
    showSectionIcons: false,
  },
};
