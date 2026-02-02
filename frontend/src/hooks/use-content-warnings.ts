import { useEffect, useMemo, useState } from "react";

export interface ContentWarning {
  type: "weak-verb" | "passive-voice" | "cliche" | "date-inconsistency";
  message: string;
}

interface UseContentWarningsOptions {
  text?: string;
  dates?: { start_date?: string; end_date?: string; current?: boolean };
  debounceMs?: number;
}

const WEAK_VERB_STARTS = [
  "helped",
  "worked on",
  "was responsible for",
  "assisted",
  "participated in",
];

const CLICHES = [
  "team player",
  "hard worker",
  "go-getter",
  "self-starter",
  "detail-oriented",
  "results-driven",
  "think outside the box",
  "synergy",
];

const PASSIVE_VOICE_RE = /\b(was|were)\s+\w+ed\b/i;

function analyzeText(text: string): ContentWarning[] {
  const warnings: ContentWarning[] = [];
  if (!text.trim()) return warnings;

  const lower = text.toLowerCase().trimStart();

  // Weak verbs
  for (const verb of WEAK_VERB_STARTS) {
    if (lower.startsWith(verb)) {
      warnings.push({
        type: "weak-verb",
        message: "Consider starting with a stronger action verb",
      });
      break;
    }
  }

  // Passive voice
  if (PASSIVE_VOICE_RE.test(text)) {
    warnings.push({
      type: "passive-voice",
      message: "Consider using active voice for stronger impact",
    });
  }

  // Cliches
  for (const cliche of CLICHES) {
    if (lower.includes(cliche)) {
      warnings.push({
        type: "cliche",
        message: "Consider replacing this common cliche with specific evidence",
      });
      break;
    }
  }

  return warnings;
}

function analyzeDates(dates: {
  start_date?: string;
  end_date?: string;
  current?: boolean;
}): ContentWarning[] {
  const warnings: ContentWarning[] = [];
  if (
    dates.start_date &&
    dates.end_date &&
    !dates.current &&
    dates.end_date < dates.start_date
  ) {
    warnings.push({
      type: "date-inconsistency",
      message: "End date is before start date",
    });
  }
  return warnings;
}

export function useContentWarnings(
  options: UseContentWarningsOptions
): ContentWarning[] {
  const { text, dates, debounceMs = 300 } = options;
  const [debouncedText, setDebouncedText] = useState(text);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedText(text), debounceMs);
    return () => clearTimeout(id);
  }, [text, debounceMs]);

  return useMemo(() => {
    const warnings: ContentWarning[] = [];
    if (debouncedText) {
      warnings.push(...analyzeText(debouncedText));
    }
    if (dates) {
      warnings.push(...analyzeDates(dates));
    }
    return warnings;
  }, [debouncedText, dates]);
}
