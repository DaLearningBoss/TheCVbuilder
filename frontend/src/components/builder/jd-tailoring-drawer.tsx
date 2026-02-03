"use client";

import { useEffect, useState, useCallback } from "react";
import { X, Sparkles, Loader2, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  analyzeJobDescription,
  type AnalyzeJDResponse,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { UpgradeModal } from "@/components/upgrade-modal";
import type { CVContent } from "@/lib/cv-types";

interface JDTailoringDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cvContent: CVContent;
  targetRole?: string | null;
}

export function JDTailoringDrawer({
  isOpen,
  onClose,
  cvContent,
  targetRole,
}: JDTailoringDrawerProps) {
  const { isPro } = useAuth();
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AnalyzeJDResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onClose();
    },
    [onClose]
  );

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleAnalyze = async () => {
    if (!isPro) {
      setUpgradeModalOpen(true);
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await analyzeJobDescription(
        jobDescription,
        cvContent as Record<string, unknown>,
        targetRole
      );
      setResults(res);
    } catch (err: unknown) {
      // Handle Pro required error
      const apiError = err as { status?: number; body?: { error?: string } };
      if (apiError?.status === 403 && apiError?.body?.error === "pro_required") {
        setUpgradeModalOpen(true);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  const scoreColor =
    results && results.overall_match_score >= 70
      ? "text-green-600"
      : results && results.overall_match_score >= 40
        ? "text-amber-600"
        : "text-red-600";

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="jd-drawer-title"
        className="fixed right-0 top-0 z-50 flex h-full w-[520px] max-w-[90vw] flex-col bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
          <h2 id="jd-drawer-title" className="text-lg font-semibold">
            Job Description Tailoring
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Close tailoring drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="space-y-4">
            {/* Textarea */}
            <div className="space-y-2">
              <label
                htmlFor="jd-textarea"
                className="text-sm font-medium leading-none"
              >
                Paste the job description
              </label>
              <textarea
                id="jd-textarea"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description here to analyze how well your CV matches the requirements..."
                className="flex min-h-[160px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-y"
                rows={6}
              />
            </div>

            {/* Analyze button */}
            <Button
              onClick={handleAnalyze}
              disabled={jobDescription.trim().length < 50 || loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !isPro ? (
                <Crown className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "Analyzing..." : !isPro ? "Analyze Match (Pro)" : "Analyze Match"}
            </Button>

            {jobDescription.trim().length > 0 &&
              jobDescription.trim().length < 50 && (
                <p className="text-xs text-muted-foreground">
                  Please paste at least 50 characters of the job description.
                </p>
              )}

            {/* Error */}
            {error && (
              <div className="text-sm text-destructive flex items-center gap-2">
                <span>{error}</span>
                <Button variant="ghost" size="sm" onClick={handleAnalyze}>
                  Try again
                </Button>
              </div>
            )}

            {/* Results */}
            {results && (
              <div className="space-y-6 pt-2">
                {/* Match score */}
                <div className="text-center space-y-1">
                  <p className={`text-4xl font-bold ${scoreColor}`}>
                    {results.overall_match_score}%
                  </p>
                  <p className="text-sm text-muted-foreground">Match Score</p>
                </div>

                {/* Summary */}
                <p className="text-sm">{results.summary}</p>

                <hr className="border-border" />

                {/* Matched keywords */}
                {results.matched_keywords.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">
                      Matched Keywords ({results.matched_keywords.length})
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {results.matched_keywords.map((k, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs text-green-800"
                          title={`Found in: ${k.found_in.join(", ")}`}
                        >
                          {k.keyword}
                          <span className="text-green-600/70">
                            ({k.found_in.join(", ")})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing keywords */}
                {results.missing_keywords.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">
                      Missing Keywords ({results.missing_keywords.length})
                    </h3>
                    <div className="space-y-2">
                      {results.missing_keywords.map((k, i) => (
                        <div
                          key={i}
                          className="rounded-md border bg-amber-50/50 p-3 space-y-1"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {k.keyword}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                k.importance === "high"
                                  ? "bg-red-100 text-red-700"
                                  : k.importance === "medium"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {k.importance}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {k.suggestion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upgrade modal */}
      <UpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        feature="ai"
      />
    </>
  );
}
