// Template type system
export type {
  TemplateCategory,
  TemplateTier,
  TemplateMeta,
  TemplateTypography,
  TemplateSpacing,
  TemplateColors,
  TemplateLayout,
  TemplateConfig,
  TemplateCustomization,
} from "./template-types";

export { ATS_SAFE_FONTS } from "./template-types";

// Template registry
export {
  DEFAULT_TEMPLATE_ID,
  getTemplate,
  getAllTemplates,
  getTemplatesByCategory,
} from "./template-registry";
