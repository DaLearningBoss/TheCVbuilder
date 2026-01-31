"use client";

import { cn } from "@/lib/utils";
import type { TemplateConfig } from "@/lib/templates";

interface TemplateCardProps {
  template: TemplateConfig;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  corporate: "bg-blue-100 text-blue-700",
  technical: "bg-emerald-100 text-emerald-700",
  creative: "bg-purple-100 text-purple-700",
  executive: "bg-amber-100 text-amber-700",
};

export function TemplateCard({
  template,
  isSelected,
  onSelect,
}: TemplateCardProps) {
  const { meta, typography, colors } = template;

  return (
    <button
      type="button"
      onClick={() => onSelect(meta.id)}
      className={cn(
        "group relative flex flex-col rounded-lg border bg-card text-left shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isSelected && "ring-2 ring-primary border-primary"
      )}
    >
      {/* Thumbnail area with stylized preview */}
      <div
        className="relative h-40 w-full overflow-hidden rounded-t-lg"
        style={{ background: meta.thumbnail }}
      >
        {/* Miniature page overlay */}
        <div className="absolute inset-3 rounded bg-white shadow-sm flex flex-col px-3 py-2 overflow-hidden">
          {/* Template name in heading font */}
          <div
            className="text-xs font-bold truncate"
            style={{
              fontFamily: typography.headingFontFamily,
              color: colors.text,
            }}
          >
            {meta.name}
          </div>
          {/* Accent color horizontal rule */}
          <div
            className="mt-1 h-0.5 w-full"
            style={{ backgroundColor: colors.primary }}
          />
          {/* Simulated text lines */}
          <div className="mt-1.5 flex flex-col gap-1">
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.3, width: "80%" }}
            />
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.3, width: "65%" }}
            />
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.3, width: "90%" }}
            />
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.2, width: "50%" }}
            />
          </div>
          {/* Second section */}
          <div
            className="mt-2 h-0.5 w-full"
            style={{ backgroundColor: colors.primary, opacity: 0.5 }}
          />
          <div className="mt-1.5 flex flex-col gap-1">
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.3, width: "70%" }}
            />
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: colors.secondary, opacity: 0.3, width: "85%" }}
            />
          </div>
        </div>

        {/* Selected checkmark overlay */}
        {isSelected && (
          <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path
                fillRule="evenodd"
                d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Template info */}
      <div className="flex flex-col gap-1.5 p-3">
        <span className="text-sm font-medium leading-none">{meta.name}</span>
        <span
          className={cn(
            "inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium",
            CATEGORY_COLORS[meta.category] ?? "bg-gray-100 text-gray-700"
          )}
        >
          {meta.category.charAt(0).toUpperCase() + meta.category.slice(1)}
        </span>
      </div>
    </button>
  );
}
