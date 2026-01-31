"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  SECTION_LABELS,
  type SectionKey,
  type SectionMetaMap,
  getSectionLabel,
} from "@/lib/cv-types";

interface BuilderStepperProps {
  steps: readonly SectionKey[];
  currentStep: number;
  onStepClick: (index: number) => void;
  completedSteps: Set<number>;
  sectionMeta?: SectionMetaMap;
}

export function BuilderStepper({
  steps,
  currentStep,
  onStepClick,
  completedSteps,
  sectionMeta,
}: BuilderStepperProps) {
  // Filter out hidden sections for display
  const visibleSteps = sectionMeta
    ? steps.filter((key) => !sectionMeta[key]?.hidden)
    : steps;

  const isFirst = currentStep === 0;
  const isLast = currentStep === visibleSteps.length - 1;

  return (
    <div className="flex flex-col h-full">
      {/* Step list - vertical on desktop, horizontal scroll on mobile */}
      <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 flex-1">
        {visibleSteps.map((key, index) => {
          const isActive = index === currentStep;
          // Use the global index from the full steps array for completion check
          const globalIndex = Array.from(steps).indexOf(key);
          const isCompleted = completedSteps.has(globalIndex);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onStepClick(index)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors text-left whitespace-nowrap md:whitespace-normal",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isActive
                    ? "bg-primary-foreground text-primary"
                    : isCompleted
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>
              <span>{getSectionLabel(key, sectionMeta)}</span>
            </button>
          );
        })}
      </nav>

      {/* Navigation buttons */}
      <div className="flex gap-2 pt-4 border-t mt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onStepClick(currentStep - 1)}
          disabled={isFirst}
          className="flex-1"
        >
          Previous
        </Button>
        <Button
          size="sm"
          onClick={() => onStepClick(currentStep + 1)}
          disabled={isLast}
          className="flex-1"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
