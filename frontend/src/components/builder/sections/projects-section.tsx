"use client";

import type { ProjectEntry } from "@/lib/cv-types";

interface ProjectsSectionProps {
  data?: ProjectEntry[];
  onUpdate: (data: ProjectEntry[]) => void;
}

export function ProjectsSection({
  data,
  onUpdate,
}: ProjectsSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Projects</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
