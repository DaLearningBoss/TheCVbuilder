"use client";

import type { SummaryContent } from "@/lib/cv-types";

interface SummarySectionProps {
  data?: SummaryContent;
  onUpdate: (data: SummaryContent) => void;
}

export function SummarySection({ data, onUpdate }: SummarySectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Summary</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
