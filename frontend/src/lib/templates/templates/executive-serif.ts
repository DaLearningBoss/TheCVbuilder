import type { TemplateConfig } from "../template-types";

export const executiveSerif: TemplateConfig = {
  meta: {
    id: "executive-serif",
    name: "Executive Serif",
    description:
      "A distinguished serif template with Cambria headings and warm gold accents. Conveys authority.",
    category: "executive",
    thumbnail:
      "linear-gradient(135deg, #92400e 0%, #b45309 35%, #fffbeb 35%, #ffffff 100%)",
    tier: "free",
  },
  typography: {
    fontFamily: "'Times New Roman', Times, serif",
    headingFontFamily: "Cambria, Georgia, serif",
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
    primary: "#92400e",
    text: "#1c1917",
    secondary: "#78716c",
    background: "#ffffff",
    divider: "#92400e",
  },
  layout: {
    headerAlignment: "center",
    sectionDivider: "line",
    bulletStyle: "disc",
    datePosition: "right",
    nameSize: "26pt",
    showSectionIcons: false,
  },
};
