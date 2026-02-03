"use client";

import { useEffect, useCallback, useState } from "react";
import { X } from "lucide-react";
import type { TemplateCustomization } from "@/lib/templates";
import { useAuth } from "@/lib/auth";
import { TemplateCatalog } from "@/components/template-catalog/template-catalog";
import { TemplateCustomizer } from "@/components/template-catalog/template-customizer";
import { UpgradeModal } from "@/components/upgrade-modal";

// ---------- Props ----------

interface TemplateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTemplateId: string;
  customization: TemplateCustomization;
  onSelectTemplate: (templateId: string) => void;
  onCustomizationChange: (customization: TemplateCustomization) => void;
}

// ---------- Component ----------

export function TemplateDrawer({
  isOpen,
  onClose,
  selectedTemplateId,
  customization,
  onSelectTemplate,
  onCustomizationChange,
}: TemplateDrawerProps) {
  const { isPro } = useAuth();
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [selectedProTemplate, setSelectedProTemplate] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const handleProTemplateClick = useCallback(
    (templateId: string, templateName: string) => {
      setSelectedProTemplate({ id: templateId, name: templateName });
      setUpgradeModalOpen(true);
    },
    []
  );

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onClose();
    },
    [onClose]
  );

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-drawer-title"
        className="fixed right-0 top-0 z-50 flex h-full w-[480px] max-w-[90vw] flex-col bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
          <h2
            id="template-drawer-title"
            className="text-lg font-semibold"
          >
            Templates
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Close template drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex flex-col gap-8">
            {/* Template catalog */}
            <TemplateCatalog
              selectedTemplateId={selectedTemplateId}
              onSelectTemplate={onSelectTemplate}
              isPro={isPro}
              onProTemplateClick={handleProTemplateClick}
            />

            {/* Divider */}
            <hr className="border-border" />

            {/* Template customizer */}
            <TemplateCustomizer
              templateId={selectedTemplateId}
              customization={customization}
              onCustomizationChange={onCustomizationChange}
            />
          </div>
        </div>
      </div>

      {/* Upgrade modal */}
      <UpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        feature="template"
        templateName={selectedProTemplate?.name}
      />
    </>
  );
}
