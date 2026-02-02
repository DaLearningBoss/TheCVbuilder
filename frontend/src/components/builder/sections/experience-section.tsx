"use client";

import { useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { BulletImprover } from "@/components/builder/bullet-improver";
import { ContentWarningBadge } from "@/components/builder/content-warning-badge";
import { useContentWarnings } from "@/hooks/use-content-warnings";
import { useGapDetection } from "@/hooks/use-gap-detection";
import { GapDetector } from "@/components/builder/gap-detector";
import type { ExperienceEntry } from "@/lib/cv-types";

const MD_SYNTAX = /[*_`\[]/;

// ---------- BulletRow sub-component ----------

interface BulletRowProps {
  bullet: string;
  entryId: string;
  bulletIndex: number;
  context: Record<string, string>;
  isImproving: boolean;
  onUpdate: (value: string) => void;
  onRemove: () => void;
  onImprove: () => void;
  onAcceptImprovement: (text: string) => void;
  onCloseImprover: () => void;
}

function BulletRow({
  bullet,
  entryId,
  bulletIndex,
  context,
  isImproving,
  onUpdate,
  onRemove,
  onImprove,
  onAcceptImprovement,
  onCloseImprover,
}: BulletRowProps) {
  const warnings = useContentWarnings({ text: bullet });

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs mt-0.5">-</span>
        <Input
          value={bullet}
          onChange={(e) => onUpdate(e.target.value)}
          placeholder="Describe an achievement or responsibility..."
          className="flex-1"
        />
        {bullet.trim() && (
          <button
            type="button"
            onClick={onImprove}
            className="p-1 rounded hover:bg-accent transition-colors"
            aria-label="Improve bullet with AI"
          >
            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          className="p-1 rounded hover:bg-accent transition-colors"
          aria-label="Remove bullet"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>
      {bullet && MD_SYNTAX.test(bullet) && (
        <div className="mt-1 ml-4 rounded bg-muted px-3 py-1.5 text-sm prose prose-sm prose-neutral max-w-none [&>p]:m-0">
          <ReactMarkdown>{bullet}</ReactMarkdown>
        </div>
      )}
      <ContentWarningBadge warnings={warnings} />
      {isImproving && (
        <BulletImprover
          bullet={bullet}
          context={context}
          onAccept={onAcceptImprovement}
          onClose={onCloseImprover}
        />
      )}
    </div>
  );
}

// ---------- DateWarnings sub-component ----------

function DateWarnings({
  start_date,
  end_date,
  current,
}: {
  start_date?: string;
  end_date?: string;
  current?: boolean;
}) {
  const warnings = useContentWarnings({
    dates: { start_date, end_date, current },
  });
  return <ContentWarningBadge warnings={warnings} />;
}

// ---------- Main component ----------

interface ExperienceSectionProps {
  data?: ExperienceEntry[];
  onUpdate: (data: ExperienceEntry[]) => void;
}

export function ExperienceSection({
  data,
  onUpdate,
}: ExperienceSectionProps) {
  const entries = data ?? [];
  const gaps = useGapDetection(entries);
  const [improvingBullet, setImprovingBullet] = useState<{
    entryId: string;
    bulletIndex: number;
  } | null>(null);

  const addEntry = useCallback(() => {
    const newEntry: ExperienceEntry = {
      id: crypto.randomUUID(),
      company: "",
      title: "",
      location: "",
      start_date: "",
      end_date: "",
      current: false,
      bullets: [],
    };
    onUpdate([...entries, newEntry]);
  }, [entries, onUpdate]);

  const removeEntry = useCallback(
    (id: string) => {
      onUpdate(entries.filter((e) => e.id !== id));
    },
    [entries, onUpdate]
  );

  const updateEntry = useCallback(
    (id: string, field: keyof ExperienceEntry, value: unknown) => {
      onUpdate(
        entries.map((e) => {
          if (e.id !== id) return e;
          const updated = { ...e, [field]: value };
          // Clear end_date when marking as current
          if (field === "current" && value === true) {
            updated.end_date = "";
          }
          return updated;
        })
      );
    },
    [entries, onUpdate]
  );

  const addBullet = useCallback(
    (entryId: string) => {
      onUpdate(
        entries.map((e) =>
          e.id === entryId
            ? { ...e, bullets: [...(e.bullets ?? []), ""] }
            : e
        )
      );
    },
    [entries, onUpdate]
  );

  const updateBullet = useCallback(
    (entryId: string, bulletIndex: number, value: string) => {
      onUpdate(
        entries.map((e) => {
          if (e.id !== entryId) return e;
          const bullets = [...(e.bullets ?? [])];
          bullets[bulletIndex] = value;
          return { ...e, bullets };
        })
      );
    },
    [entries, onUpdate]
  );

  const removeBullet = useCallback(
    (entryId: string, bulletIndex: number) => {
      onUpdate(
        entries.map((e) => {
          if (e.id !== entryId) return e;
          const bullets = (e.bullets ?? []).filter(
            (_, i) => i !== bulletIndex
          );
          return { ...e, bullets };
        })
      );
    },
    [entries, onUpdate]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Experience</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add your work experience, starting with the most recent position.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No experience entries yet. Click &quot;Add Experience&quot; to get
            started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, idx) => (
            <div key={entry.id}>
              {/* Gap detector card before this entry */}
              {gaps
                .filter((g) => g.afterEntryId === entry.id)
                .map((gap) => (
                  <div key={`gap-${gap.gapStart}-${gap.gapEnd}`} className="mb-4">
                    <GapDetector gap={gap} />
                  </div>
                ))}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-sm font-medium text-muted-foreground">
                      Position {idx + 1}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => removeEntry(entry.id)}
                      aria-label="Remove entry"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Company</Label>
                      <Input
                        value={entry.company ?? ""}
                        onChange={(e) =>
                          updateEntry(entry.id, "company", e.target.value)
                        }
                        placeholder="Acme Corp"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Job Title</Label>
                      <Input
                        value={entry.title ?? ""}
                        onChange={(e) =>
                          updateEntry(entry.id, "title", e.target.value)
                        }
                        placeholder="Software Engineer"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Input
                        value={entry.location ?? ""}
                        onChange={(e) =>
                          updateEntry(entry.id, "location", e.target.value)
                        }
                        placeholder="San Francisco, CA"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input
                        type="month"
                        value={entry.start_date ?? ""}
                        onChange={(e) =>
                          updateEntry(entry.id, "start_date", e.target.value)
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <Input
                        type="month"
                        value={entry.end_date ?? ""}
                        onChange={(e) =>
                          updateEntry(entry.id, "end_date", e.target.value)
                        }
                        disabled={entry.current}
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        id={`current-${entry.id}`}
                        checked={entry.current ?? false}
                        onChange={(e) =>
                          updateEntry(entry.id, "current", e.target.checked)
                        }
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      <Label htmlFor={`current-${entry.id}`} className="text-sm">
                        I currently work here
                      </Label>
                    </div>
                  </div>

                  {/* Date warnings */}
                  <DateWarnings
                    start_date={entry.start_date}
                    end_date={entry.end_date}
                    current={entry.current}
                  />

                  {/* Bullets */}
                  <div className="mt-4 space-y-2">
                    <Label>Key Achievements / Responsibilities</Label>
                    {(entry.bullets ?? []).map((bullet, bIdx) => (
                      <BulletRow
                        key={bIdx}
                        bullet={bullet}
                        entryId={entry.id}
                        bulletIndex={bIdx}
                        context={{
                          job_title: entry.title ?? "",
                          company: entry.company ?? "",
                          section: "experience",
                        }}
                        isImproving={
                          improvingBullet?.entryId === entry.id &&
                          improvingBullet.bulletIndex === bIdx
                        }
                        onUpdate={(value) =>
                          updateBullet(entry.id, bIdx, value)
                        }
                        onRemove={() => removeBullet(entry.id, bIdx)}
                        onImprove={() =>
                          setImprovingBullet({
                            entryId: entry.id,
                            bulletIndex: bIdx,
                          })
                        }
                        onAcceptImprovement={(text) => {
                          updateBullet(entry.id, bIdx, text);
                          setImprovingBullet(null);
                        }}
                        onCloseImprover={() => setImprovingBullet(null)}
                      />
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => addBullet(entry.id)}
                      className="text-xs"
                    >
                      <Plus className="h-3 w-3" />
                      Add bullet
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}

      <Button variant="outline" onClick={addEntry}>
        <Plus className="h-4 w-4" />
        Add Experience
      </Button>
    </div>
  );
}
