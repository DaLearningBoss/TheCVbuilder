import type { TemplateConfig } from "../template-types";

export const creativeElegant: TemplateConfig = {
  meta: {
    id: "creative-elegant",
    name: "Creative Elegant",
    description:
      "A sophisticated template with Garamond typography and rose accents. Elegant yet professional.",
    category: "creative",
    thumbnail:
      "linear-gradient(135deg, #be185d 0%, #ec4899 40%, #fdf2f8 40%, #ffffff 100%)",
    tier: "pro",
  },
  typography: {
    fontFamily: "Garamond, 'Times New Roman', serif",
    headingFontFamily: "Garamond, 'Times New Roman', serif",
    baseFontSize: "11.5pt",
    lineHeight: "1.5",
    headingSize: "17pt",
    subheadingSize: "12.5pt",
    bodySize: "11.5pt",
    smallSize: "9.5pt",
  },
  spacing: {
    marginTop: "52px",
    marginBottom: "52px",
    marginLeft: "60px",
    marginRight: "60px",
    sectionGap: "22px",
    itemGap: "14px",
    lineGap: "5px",
  },
  colors: {
    primary: "#be185d",
    text: "#1c1917",
    secondary: "#78716c",
    background: "#ffffff",
    divider: "#be185d",
  },
  layout: {
    headerAlignment: "center",
    sectionDivider: "double-line",
    bulletStyle: "disc",
    datePosition: "below",
    nameSize: "26pt",
    showSectionIcons: false,
  },
};
