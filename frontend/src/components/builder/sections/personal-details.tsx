"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PersonalDetails } from "@/lib/cv-types";

interface PersonalDetailsSectionProps {
  data?: PersonalDetails;
  onUpdate: (data: PersonalDetails) => void;
}

export function PersonalDetailsSection({
  data,
  onUpdate,
}: PersonalDetailsSectionProps) {
  const handleChange = useCallback(
    (field: keyof PersonalDetails, value: string) => {
      onUpdate({
        ...data,
        [field]: value,
      });
    },
    [data, onUpdate]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Personal Details</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add your contact information so employers can reach you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="full_name">
            Full Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="full_name"
            placeholder="John Doe"
            value={data?.full_name ?? ""}
            onChange={(e) => handleChange("full_name", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">
            Email <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="john@example.com"
            value={data?.email ?? ""}
            onChange={(e) => handleChange("email", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="+1 (555) 123-4567"
            value={data?.phone ?? ""}
            onChange={(e) => handleChange("phone", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            placeholder="New York, NY"
            value={data?.location ?? ""}
            onChange={(e) => handleChange("location", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="linkedin">LinkedIn URL</Label>
          <Input
            id="linkedin"
            type="url"
            placeholder="https://linkedin.com/in/johndoe"
            value={data?.linkedin ?? ""}
            onChange={(e) => handleChange("linkedin", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="website">Website / Portfolio URL</Label>
          <Input
            id="website"
            type="url"
            placeholder="https://johndoe.dev"
            value={data?.website ?? ""}
            onChange={(e) => handleChange("website", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
