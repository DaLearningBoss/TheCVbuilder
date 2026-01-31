"use client";

import { useState, useCallback, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import type { SkillsContent } from "@/lib/cv-types";

interface SkillsSectionProps {
  data?: SkillsContent;
  onUpdate: (data: SkillsContent) => void;
}

export function SkillsSection({ data, onUpdate }: SkillsSectionProps) {
  const [inputValue, setInputValue] = useState("");
  const items = data?.items ?? [];

  const addSkill = useCallback(
    (skill: string) => {
      const trimmed = skill.trim();
      if (!trimmed) return;
      // Avoid duplicates (case-insensitive)
      if (items.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return;
      onUpdate({ ...data, items: [...items, trimmed] });
    },
    [data, items, onUpdate]
  );

  const removeSkill = useCallback(
    (index: number) => {
      const updated = items.filter((_, i) => i !== index);
      onUpdate({ ...data, items: updated });
    },
    [data, items, onUpdate]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(inputValue);
      setInputValue("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Skills</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add your technical and professional skills. Press Enter or comma to
          add each skill.
        </p>
      </div>

      {/* Skill chips */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {items.map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground"
            >
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(index)}
                className="ml-0.5 rounded-full p-0.5 hover:bg-accent hover:text-accent-foreground transition-colors"
                aria-label={`Remove ${skill}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="space-y-2">
        <Label htmlFor="skill-input">Add a skill</Label>
        <Input
          id="skill-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g., JavaScript, Project Management, Data Analysis"
        />
        <p className="text-xs text-muted-foreground">
          {items.length} skill{items.length !== 1 ? "s" : ""} added
        </p>
      </div>
    </div>
  );
}
