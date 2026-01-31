"use client";

import type { ExperienceEntry } from "@/lib/cv-types";

interface ExperienceSectionProps {
  data?: ExperienceEntry[];
  onUpdate: (data: ExperienceEntry[]) => void;
}

export function ExperienceSection({
  data,
  onUpdate,
}: ExperienceSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Experience</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
