"use client";

import type { SkillsContent } from "@/lib/cv-types";

interface SkillsSectionProps {
  data?: SkillsContent;
  onUpdate: (data: SkillsContent) => void;
}

export function SkillsSection({ data, onUpdate }: SkillsSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Skills</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
