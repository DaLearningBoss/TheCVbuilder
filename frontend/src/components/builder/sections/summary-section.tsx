"use client";

import { useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Label } from "@/components/ui/label";
import { ContentWarningBadge } from "@/components/builder/content-warning-badge";
import { useContentWarnings } from "@/hooks/use-content-warnings";
import type { SummaryContent } from "@/lib/cv-types";

const MAX_CHARS = 500;

interface SummarySectionProps {
  data?: SummaryContent;
  onUpdate: (data: SummaryContent) => void;
}

export function SummarySection({ data, onUpdate }: SummarySectionProps) {
  const text = data?.text ?? "";
  const charCount = text.length;
  const [showPreview, setShowPreview] = useState(false);
  const warnings = useContentWarnings({ text });

  const handleChange = useCallback(
    (value: string) => {
      onUpdate({ ...data, text: value });
    },
    [data, onUpdate]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Professional Summary</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Write a brief overview of your professional background and career
          goals. You can use **bold**, *italic*, and other markdown formatting.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="summary-text">Summary</Label>
        <textarea
          id="summary-text"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Experienced software engineer with 5+ years building scalable web applications..."
          className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y"
          rows={5}
        />
        <ContentWarningBadge warnings={warnings} />
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="text-xs text-primary hover:underline"
          >
            {showPreview ? "Hide preview" : "Show preview"}
          </button>
          <p className="text-xs text-muted-foreground">
            {charCount} / {MAX_CHARS} characters
          </p>
        </div>

        {showPreview && text && (
          <div className="rounded-md border border-input bg-muted/50 p-4 prose prose-sm prose-neutral max-w-none">
            <ReactMarkdown>{text}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
