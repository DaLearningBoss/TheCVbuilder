"use client";

import type {
  CVContent,
  SectionKey,
  SectionMetaMap,
} from "@/lib/cv-types";
import { getSectionLabel } from "@/lib/cv-types";
import type { TemplateCustomization } from "@/lib/templates";
import { getTemplate, DEFAULT_TEMPLATE_ID } from "@/lib/templates";

import {
  renderHeader,
  renderSummary,
  renderExperience,
  renderEducation,
  renderSkills,
  renderCertifications,
  renderProjects,
} from "./section-renderers";
import { mergeCustomization } from "./section-renderers";

// ---------- Props ----------

interface CVRendererProps {
  content: CVContent;
  templateId: string;
  customization?: TemplateCustomization;
  sectionOrder: SectionKey[];
  sectionMeta?: SectionMetaMap;
  className?: string;
}

// ---------- Component ----------

export function CVRenderer({
  content,
  templateId,
  customization,
  sectionOrder,
  sectionMeta,
  className,
}: CVRendererProps) {
  // Look up template -- fall back to default if not found
  const config =
    getTemplate(templateId) ?? getTemplate(DEFAULT_TEMPLATE_ID)!;

  // Merge customization overrides
  const styles = mergeCustomization(config, customization);

  // Filter out hidden sections
  const visibleSections = sectionOrder.filter(
    (key) => !sectionMeta?.[key]?.hidden,
  );

  // Render a single section by key
  function renderSection(key: SectionKey) {
    const label = getSectionLabel(key, sectionMeta);

    switch (key) {
      case "personal_details":
        if (!content.personal_details) return null;
        return renderHeader(content.personal_details, config, customization);

      case "summary":
        if (!content.summary) return null;
        return renderSummary(content.summary, label, config, customization);

      case "experience":
        if (!content.experience || content.experience.length === 0)
          return null;
        return renderExperience(
          content.experience,
          label,
          config,
          customization,
        );

      case "education":
        if (!content.education || content.education.length === 0) return null;
        return renderEducation(
          content.education,
          label,
          config,
          customization,
        );

      case "skills":
        if (!content.skills) return null;
        return renderSkills(content.skills, label, config, customization);

      case "certifications":
        if (!content.certifications || content.certifications.length === 0)
          return null;
        return renderCertifications(
          content.certifications,
          label,
          config,
          customization,
        );

      case "projects":
        if (!content.projects || content.projects.length === 0) return null;
        return renderProjects(
          content.projects,
          label,
          config,
          customization,
        );

      default:
        return null;
    }
  }

  return (
    <div className={className}>
      <div
        style={{
          backgroundColor: styles.colors.background,
          fontFamily: styles.typography.fontFamily,
          fontSize: styles.typography.baseFontSize,
          lineHeight: styles.typography.lineHeight,
          color: styles.colors.text,
          paddingTop: styles.spacing.marginTop,
          paddingBottom: styles.spacing.marginBottom,
          paddingLeft: styles.spacing.marginLeft,
          paddingRight: styles.spacing.marginRight,
          boxShadow:
            "0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.06)",
          minHeight: "100%",
        }}
      >
        {visibleSections.map((key) => (
          <div key={key}>{renderSection(key)}</div>
        ))}
      </div>
    </div>
  );
}
