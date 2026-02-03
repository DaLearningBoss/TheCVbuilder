// ---------- Template Type System ----------

export type TemplateCategory = "corporate" | "technical" | "creative" | "executive";
export type TemplateTier = "free" | "pro";

export interface TemplateMeta {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  thumbnail: string; // CSS gradient string for catalog preview (no image files)
  tier: TemplateTier; // "free" templates available to all, "pro" requires subscription
}

export interface TemplateTypography {
  fontFamily: string; // CSS font-family string (system/ATS-safe fonts only)
  headingFontFamily: string; // Can differ from body for variety
  baseFontSize: string; // e.g., "11pt"
  lineHeight: string; // e.g., "1.4"
  headingSize: string; // e.g., "18pt"
  subheadingSize: string; // e.g., "13pt"
  bodySize: string; // e.g., "11pt"
  smallSize: string; // e.g., "9pt"
}

export interface TemplateSpacing {
  marginTop: string;
  marginBottom: string;
  marginLeft: string;
  marginRight: string;
  sectionGap: string; // gap between sections
  itemGap: string; // gap between items within a section
  lineGap: string; // gap between lines within an item
}

export interface TemplateColors {
  primary: string; // accent color (headings, lines, etc.)
  text: string; // main text color
  secondary: string; // muted text (dates, locations)
  background: string; // page background
  divider: string; // section divider color
}

export interface TemplateLayout {
  headerAlignment: "left" | "center";
  sectionDivider: "line" | "thick-line" | "double-line" | "none" | "dots";
  bulletStyle: "disc" | "dash" | "square" | "none";
  datePosition: "right" | "below"; // dates inline-right or below title
  nameSize: string; // name font size override
  showSectionIcons: false; // ALWAYS false for ATS
}

export interface TemplateConfig {
  meta: TemplateMeta;
  typography: TemplateTypography;
  spacing: TemplateSpacing;
  colors: TemplateColors;
  layout: TemplateLayout;
}

// User customization overrides (partial -- anything not set uses template defaults)
export interface TemplateCustomization {
  fontFamily?: string;
  headingFontFamily?: string;
  accentColor?: string;
  marginTop?: string;
  marginBottom?: string;
  marginLeft?: string;
  marginRight?: string;
  sectionGap?: string;
  baseFontSize?: string;
}

// ATS-safe font whitelist
export const ATS_SAFE_FONTS = [
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Calibri", value: "Calibri, 'Gill Sans', sans-serif" },
  { label: "Cambria", value: "Cambria, Georgia, serif" },
  { label: "Garamond", value: "Garamond, 'Times New Roman', serif" },
  { label: "Georgia", value: "Georgia, Cambria, serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
] as const;
