"use client";

import type { CertificationEntry } from "@/lib/cv-types";

interface CertificationsSectionProps {
  data?: CertificationEntry[];
  onUpdate: (data: CertificationEntry[]) => void;
}

export function CertificationsSection({
  data,
  onUpdate,
}: CertificationsSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Certifications</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
