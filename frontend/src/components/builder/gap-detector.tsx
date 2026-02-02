"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { suggestGapFraming, type GapFramingSuggestion } from "@/lib/api";
import type { EmploymentGap } from "@/hooks/use-gap-detection";

interface GapDetectorProps {
  gap: EmploymentGap;
}

const FRAMING_COLORS: Record<string, string> = {
  freelance: "bg-blue-100 text-blue-700",
  education: "bg-purple-100 text-purple-700",
  project: "bg-green-100 text-green-700",
  personal: "bg-pink-100 text-pink-700",
  career_break: "bg-gray-100 text-gray-700",
};

export function GapDetector({ gap }: GapDetectorProps) {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<GapFramingSuggestion[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleSuggest = async () => {
    setLoading(true);
    setError(null);
    setSuggestions(null);
    try {
      const res = await suggestGapFraming(
        gap.gapStart,
        gap.gapEnd,
        gap.gapMonths,
        gap.roleBefore,
        gap.roleAfter
      );
      setSuggestions(res.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50/50 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-800">
            {gap.gapMonths}-month gap detected
          </p>
          <p className="text-xs text-amber-600">
            {gap.gapStart} &mdash; {gap.gapEnd}
            {gap.roleBefore && gap.roleAfter && (
              <span>
                {" "}
                (between {gap.roleBefore} and {gap.roleAfter})
              </span>
            )}
          </p>
        </div>
        {!suggestions && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleSuggest}
            disabled={loading}
            className="shrink-0"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {loading ? "Loading..." : "Suggest framing"}
          </Button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="text-xs text-destructive flex items-center gap-2">
          <span>{error}</span>
          <Button variant="ghost" size="xs" onClick={handleSuggest}>
            Try again
          </Button>
        </div>
      )}

      {/* Suggestions */}
      {suggestions && suggestions.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((s, i) => (
            <div
              key={i}
              className="rounded-md border bg-background p-3 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    FRAMING_COLORS[s.framing_type] ?? "bg-gray-100 text-gray-700"
                  }`}
                >
                  {s.framing_type.replace("_", " ")}
                </span>
                <span className="text-sm font-medium">{s.title}</span>
              </div>
              <p className="text-sm text-muted-foreground">{s.description}</p>
              <p className="text-xs text-muted-foreground italic">
                {s.rationale}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
