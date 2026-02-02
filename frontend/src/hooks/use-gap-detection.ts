import { useMemo } from "react";
import type { ExperienceEntry } from "@/lib/cv-types";

export interface EmploymentGap {
  gapStart: string;
  gapEnd: string;
  gapMonths: number;
  roleBefore?: string;
  roleAfter?: string;
  afterEntryId: string;
}

function monthsBetween(dateA: string, dateB: string): number {
  const [yearA, monthA] = dateA.split("-").map(Number);
  const [yearB, monthB] = dateB.split("-").map(Number);
  return (yearB - yearA) * 12 + (monthB - monthA);
}

export function useGapDetection(
  entries?: ExperienceEntry[]
): EmploymentGap[] {
  return useMemo(() => {
    if (!entries || entries.length < 2) return [];

    // Only consider entries with at least a start_date
    const dated = entries
      .filter((e) => e.start_date)
      .map((e) => ({
        ...e,
        sortDate: e.start_date!,
        effectiveEnd: e.current ? "" : e.end_date ?? "",
      }));

    // Sort by start_date descending (most recent first, matching CV order)
    dated.sort((a, b) => b.sortDate.localeCompare(a.sortDate));

    const gaps: EmploymentGap[] = [];

    for (let i = 0; i < dated.length - 1; i++) {
      const laterEntry = dated[i];
      const earlierEntry = dated[i + 1];

      // The earlier entry needs an end date to compute a gap
      if (!earlierEntry.effectiveEnd) continue;

      const gapStart = earlierEntry.effectiveEnd;
      const gapEnd = laterEntry.sortDate;

      // gap is from the earlier entry's end to the later entry's start
      const months = monthsBetween(gapStart, gapEnd);

      if (months > 3) {
        gaps.push({
          gapStart,
          gapEnd,
          gapMonths: months,
          roleBefore: earlierEntry.title,
          roleAfter: laterEntry.title,
          afterEntryId: laterEntry.id,
        });
      }
    }

    return gaps;
  }, [entries]);
}
