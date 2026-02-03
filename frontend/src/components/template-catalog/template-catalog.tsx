"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { TemplateCategory } from "@/lib/templates";
import { getAllTemplates, getTemplatesByCategory } from "@/lib/templates";
import { TemplateCard } from "./template-card";

interface TemplateCatalogProps {
  selectedTemplateId: string;
  onSelectTemplate: (templateId: string) => void;
  isPro?: boolean;
  onProTemplateClick?: (templateId: string, templateName: string) => void;
}

const TABS: Array<{ label: string; value: TemplateCategory | "all" }> = [
  { label: "All", value: "all" },
  { label: "Corporate", value: "corporate" },
  { label: "Technical", value: "technical" },
  { label: "Creative", value: "creative" },
  { label: "Executive", value: "executive" },
];

export function TemplateCatalog({
  selectedTemplateId,
  onSelectTemplate,
  isPro = true,
  onProTemplateClick,
}: TemplateCatalogProps) {
  const [activeTab, setActiveTab] = useState<TemplateCategory | "all">("all");

  const templates =
    activeTab === "all"
      ? getAllTemplates()
      : getTemplatesByCategory(activeTab);

  return (
    <div className="flex flex-col gap-4">
      {/* Category tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={cn(
              "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === tab.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Template grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {templates.map((template) => (
          <TemplateCard
            key={template.meta.id}
            template={template}
            isSelected={selectedTemplateId === template.meta.id}
            onSelect={onSelectTemplate}
            isPro={isPro}
            onProTemplateClick={onProTemplateClick}
          />
        ))}
      </div>

      {templates.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No templates found in this category.
        </p>
      )}
    </div>
  );
}
