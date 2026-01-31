"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Palette } from "lucide-react";
import type { CVContent, SectionKey, SectionMetaMap } from "@/lib/cv-types";
import type { TemplateCustomization } from "@/lib/templates";
import { getTemplate, DEFAULT_TEMPLATE_ID } from "@/lib/templates";
import { CVRenderer } from "@/components/cv-renderer/cv-renderer";

// ---------- Props ----------

interface PreviewPanelProps {
  content: CVContent;
  templateId: string;
  customization?: TemplateCustomization;
  sectionOrder: SectionKey[];
  sectionMeta?: SectionMetaMap;
  onOpenTemplateDrawer: () => void;
}

// ---------- Constants ----------

const PAGE_WIDTH_PX = 816; // 8.5in at 96dpi
const PAGE_ASPECT = 11 / 8.5; // Letter aspect ratio
const MIN_SCALE = 0.2;
const MAX_SCALE = 1.0;

// ---------- Component ----------

export function PreviewPanel({
  content,
  templateId,
  customization,
  sectionOrder,
  sectionMeta,
  onOpenTemplateDrawer,
}: PreviewPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1.0);

  // Look up template name for toolbar display
  const template =
    getTemplate(templateId) ?? getTemplate(DEFAULT_TEMPLATE_ID);
  const templateName = template?.meta.name ?? "Unknown Template";

  // Calculate scale to fit container width
  const recalcScale = useCallback(() => {
    if (!containerRef.current) return;
    const containerWidth = containerRef.current.clientWidth;
    // Account for padding (16px each side = 32px total)
    const availableWidth = containerWidth - 32;
    const newScale = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, availableWidth / PAGE_WIDTH_PX)
    );
    setScale(newScale);
  }, []);

  // Recalculate on mount and window resize
  useEffect(() => {
    recalcScale();

    const observer = new ResizeObserver(() => {
      recalcScale();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [recalcScale]);

  const scaledHeight = PAGE_WIDTH_PX * PAGE_ASPECT * scale;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b px-4 py-2 shrink-0 bg-background">
        <span className="text-sm font-medium text-foreground truncate">
          {templateName}
        </span>
        <button
          type="button"
          onClick={onOpenTemplateDrawer}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <Palette className="h-3.5 w-3.5" />
          Change Template
        </button>
      </div>

      {/* Preview area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto bg-muted/50 p-4"
      >
        <div
          className="mx-auto"
          style={{
            width: PAGE_WIDTH_PX,
            height: PAGE_WIDTH_PX * PAGE_ASPECT,
            transform: `scale(${scale})`,
            transformOrigin: "top center",
          }}
        >
          <CVRenderer
            content={content}
            templateId={templateId}
            customization={customization}
            sectionOrder={sectionOrder}
            sectionMeta={sectionMeta}
          />
        </div>
        {/* Spacer to prevent overflow -- matches scaled height */}
        <div
          style={{
            height: scaledHeight,
            marginTop: -(PAGE_WIDTH_PX * PAGE_ASPECT) + scaledHeight,
          }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
