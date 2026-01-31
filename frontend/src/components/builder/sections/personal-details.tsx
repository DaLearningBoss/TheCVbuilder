"use client";

import type { PersonalDetails } from "@/lib/cv-types";

interface PersonalDetailsSectionProps {
  data?: PersonalDetails;
  onUpdate: (data: PersonalDetails) => void;
}

export function PersonalDetailsSection({
  data,
  onUpdate,
}: PersonalDetailsSectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Personal Details</h2>
      <p className="text-sm text-muted-foreground">Loading form...</p>
    </div>
  );
}
