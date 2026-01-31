"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { ATS_SAFE_FONTS } from "@/lib/templates";
import type { TemplateCustomization } from "@/lib/templates";
import { getTemplate } from "@/lib/templates";

interface TemplateCustomizerProps {
  templateId: string;
  customization: TemplateCustomization;
  onCustomizationChange: (customization: TemplateCustomization) => void;
}

// ---------- Spacing presets ----------

interface SpacingPreset {
  label: string;
  values: Pick<
    TemplateCustomization,
    "marginTop" | "marginBottom" | "marginLeft" | "marginRight" | "sectionGap" | "baseFontSize"
  >;
}

const SPACING_PRESETS: SpacingPreset[] = [
  {
    label: "Compact",
    values: {
      marginTop: "0.4in",
      marginBottom: "0.4in",
      marginLeft: "0.5in",
      marginRight: "0.5in",
      sectionGap: "8pt",
      baseFontSize: "10pt",
    },
  },
  {
    label: "Normal",
    values: {
      marginTop: "0.6in",
      marginBottom: "0.6in",
      marginLeft: "0.75in",
      marginRight: "0.75in",
      sectionGap: "12pt",
      baseFontSize: "11pt",
    },
  },
  {
    label: "Generous",
    values: {
      marginTop: "0.8in",
      marginBottom: "0.8in",
      marginLeft: "1in",
      marginRight: "1in",
      sectionGap: "16pt",
      baseFontSize: "12pt",
    },
  },
];

// ---------- Color swatches ----------

const ACCENT_COLORS = [
  { label: "Navy", value: "#1a365d" },
  { label: "Charcoal", value: "#2d3748" },
  { label: "Teal", value: "#0d9488" },
  { label: "Slate", value: "#475569" },
  { label: "Indigo", value: "#4338ca" },
  { label: "Rose", value: "#be185d" },
  { label: "Gold", value: "#92400e" },
  { label: "Black", value: "#0f172a" },
];

// ---------- Helpers ----------

function getActivePreset(customization: TemplateCustomization): string | null {
  for (const preset of SPACING_PRESETS) {
    const match = (Object.keys(preset.values) as Array<keyof typeof preset.values>).every(
      (key) => customization[key] === preset.values[key]
    );
    if (match) return preset.label;
  }
  return null;
}

function getEffectiveAccentColor(
  templateId: string,
  customization: TemplateCustomization
): string {
  if (customization.accentColor) return customization.accentColor;
  const template = getTemplate(templateId);
  return template?.colors.primary ?? "#1a365d";
}

function getEffectiveFont(
  templateId: string,
  customization: TemplateCustomization,
  field: "fontFamily" | "headingFontFamily"
): string {
  if (customization[field]) return customization[field]!;
  const template = getTemplate(templateId);
  if (!template) return ATS_SAFE_FONTS[0].value;
  return field === "fontFamily"
    ? template.typography.fontFamily
    : template.typography.headingFontFamily;
}

// ---------- Component ----------

export function TemplateCustomizer({
  templateId,
  customization,
  onCustomizationChange,
}: TemplateCustomizerProps) {
  const [isOpen, setIsOpen] = useState(true);

  const activePreset = getActivePreset(customization);
  const effectiveAccent = getEffectiveAccentColor(templateId, customization);
  const effectiveBodyFont = getEffectiveFont(templateId, customization, "fontFamily");
  const effectiveHeadingFont = getEffectiveFont(templateId, customization, "headingFontFamily");

  function updateCustomization(partial: Partial<TemplateCustomization>) {
    onCustomizationChange({ ...customization, ...partial });
  }

  return (
    <div className="rounded-xl border bg-card text-card-foreground shadow-sm">
      {/* Collapsible header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold hover:bg-accent/50 rounded-xl transition-colors"
      >
        <span>Customize Template</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn("h-5 w-5 transition-transform", isOpen && "rotate-180")}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="flex flex-col gap-6 px-4 pb-4">
          {/* ---------- Font Family Section ---------- */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Fonts
            </h4>

            {/* Body font */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="body-font" className="text-xs">
                Body Font
              </Label>
              <select
                id="body-font"
                value={effectiveBodyFont}
                onChange={(e) => updateCustomization({ fontFamily: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
                style={{ fontFamily: effectiveBodyFont }}
              >
                {ATS_SAFE_FONTS.map((font) => (
                  <option
                    key={font.value}
                    value={font.value}
                    style={{ fontFamily: font.value }}
                  >
                    {font.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Heading font */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="heading-font" className="text-xs">
                Heading Font
              </Label>
              <select
                id="heading-font"
                value={effectiveHeadingFont}
                onChange={(e) => updateCustomization({ headingFontFamily: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none"
                style={{ fontFamily: effectiveHeadingFont }}
              >
                {ATS_SAFE_FONTS.map((font) => (
                  <option
                    key={font.value}
                    value={font.value}
                    style={{ fontFamily: font.value }}
                  >
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ---------- Spacing Section ---------- */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Spacing
            </h4>
            <div className="flex gap-2">
              {SPACING_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateCustomization(preset.values)}
                  className={cn(
                    "flex-1 rounded-md border px-3 py-2 text-sm font-medium transition-all",
                    activePreset === preset.label
                      ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                      : "border-input bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* ---------- Accent Color Section ---------- */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Accent Color
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  title={color.label}
                  onClick={() => updateCustomization({ accentColor: color.value })}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-all",
                    effectiveAccent === color.value
                      ? "border-ring ring-2 ring-offset-2 ring-ring/50"
                      : "border-transparent hover:scale-110"
                  )}
                  style={{ backgroundColor: color.value }}
                />
              ))}

              {/* Custom color picker */}
              <div className="relative">
                <input
                  type="color"
                  value={effectiveAccent}
                  onChange={(e) => updateCustomization({ accentColor: e.target.value })}
                  title="Custom color"
                  className="h-8 w-8 cursor-pointer appearance-none rounded-full border-2 border-dashed border-muted-foreground/40 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
