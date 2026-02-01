"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Sparkles, Check } from "lucide-react";
import { improveBullet, type BulletSuggestion } from "@/lib/api";

const TONES = [
  { value: "conservative", label: "Conservative" },
  { value: "modern", label: "Modern" },
  { value: "executive", label: "Executive" },
] as const;

interface BulletImproverProps {
  bullet: string;
  context: Record<string, string>;
  onAccept: (text: string) => void;
  onClose: () => void;
}

export function BulletImprover({
  bullet,
  context,
  onAccept,
  onClose,
}: BulletImproverProps) {
  const [tone, setTone] = useState("modern");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<BulletSuggestion[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setSuggestions(null);
    try {
      const res = await improveBullet(bullet, context, tone);
      setSuggestions(res.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ml-4 mt-2 mb-1 rounded-lg border bg-muted/30 p-3 space-y-3">
      {/* Tone selector + generate */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-muted-foreground">Tone:</span>
        {TONES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTone(t.value)}
            className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
              tone === t.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
        <Button
          size="xs"
          onClick={generate}
          disabled={loading}
          className="ml-auto"
        >
          {loading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Sparkles className="h-3 w-3" />
          )}
          {loading ? "Generating..." : "Improve"}
        </Button>
      </div>

      {/* Loading state */}
      {loading && (
        <p className="text-xs text-muted-foreground">
          Generating suggestions...
        </p>
      )}

      {/* Error state */}
      {error && (
        <div className="text-xs text-destructive flex items-center gap-2">
          <span>{error}</span>
          <Button variant="ghost" size="xs" onClick={generate}>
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
              className="rounded border bg-background p-2.5 space-y-1.5"
            >
              <p className="text-sm">{s.text}</p>
              <p className="text-xs text-muted-foreground italic">
                {s.rationale}
              </p>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  onAccept(s.text);
                  onClose();
                }}
              >
                <Check className="h-3 w-3" />
                Use this
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end">
        <Button variant="ghost" size="xs" onClick={onClose}>
          Keep original
        </Button>
      </div>
    </div>
  );
}
