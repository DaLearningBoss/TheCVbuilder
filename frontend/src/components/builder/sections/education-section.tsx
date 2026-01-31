"use client";

import type { EducationEntry } from "@/lib/cv-types";

interface EducationSectionProps {
  data?: EducationEntry[];
  onUpdate: (data: EducationEntry[]) => void;
}

export function EducationSection({
  data,
  onUpdate,
}: EducationSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Education</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
