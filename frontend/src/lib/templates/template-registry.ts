import type { TemplateCategory, TemplateConfig } from "./template-types";

import { corporateClassic } from "./templates/corporate-classic";
import { corporateExecutive } from "./templates/corporate-executive";
import { technicalModern } from "./templates/technical-modern";
import { technicalMinimal } from "./templates/technical-minimal";
import { creativeBold } from "./templates/creative-bold";
import { creativeElegant } from "./templates/creative-elegant";
import { executiveSerif } from "./templates/executive-serif";
import { executivePremium } from "./templates/executive-premium";

// ---------- Registry ----------

const templates = new Map<string, TemplateConfig>();

templates.set(corporateClassic.meta.id, corporateClassic);
templates.set(corporateExecutive.meta.id, corporateExecutive);
templates.set(technicalModern.meta.id, technicalModern);
templates.set(technicalMinimal.meta.id, technicalMinimal);
templates.set(creativeBold.meta.id, creativeBold);
templates.set(creativeElegant.meta.id, creativeElegant);
templates.set(executiveSerif.meta.id, executiveSerif);
templates.set(executivePremium.meta.id, executivePremium);

// ---------- Default ----------

export const DEFAULT_TEMPLATE_ID = "corporate-classic";

// ---------- Lookups ----------

export function getTemplate(id: string): TemplateConfig | undefined {
  return templates.get(id);
}

export function getAllTemplates(): TemplateConfig[] {
  return Array.from(templates.values());
}

export function getTemplatesByCategory(
  category: TemplateCategory,
): TemplateConfig[] {
  return Array.from(templates.values()).filter(
    (t) => t.meta.category === category,
  );
}
