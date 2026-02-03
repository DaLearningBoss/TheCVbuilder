import type { TemplateConfig } from "../template-types";

export const technicalMinimal: TemplateConfig = {
  meta: {
    id: "technical-minimal",
    name: "Technical Minimal",
    description:
      "A compact, information-dense template for engineers. Square bullets and dotted dividers keep it organized.",
    category: "technical",
    thumbnail:
      "linear-gradient(135deg, #475569 0%, #64748b 30%, #f1f5f9 30%, #ffffff 100%)",
    tier: "pro",
  },
  typography: {
    fontFamily: "Calibri, 'Gill Sans', sans-serif",
    headingFontFamily: "Calibri, 'Gill Sans', sans-serif",
    baseFontSize: "10.5pt",
    lineHeight: "1.35",
    headingSize: "14pt",
    subheadingSize: "11pt",
    bodySize: "10.5pt",
    smallSize: "8.5pt",
  },
  spacing: {
    marginTop: "36px",
    marginBottom: "36px",
    marginLeft: "44px",
    marginRight: "44px",
    sectionGap: "14px",
    itemGap: "8px",
    lineGap: "3px",
  },
  colors: {
    primary: "#475569",
    text: "#0f172a",
    secondary: "#64748b",
    background: "#ffffff",
    divider: "#94a3b8",
  },
  layout: {
    headerAlignment: "left",
    sectionDivider: "dots",
    bulletStyle: "square",
    datePosition: "right",
    nameSize: "20pt",
    showSectionIcons: false,
  },
};
