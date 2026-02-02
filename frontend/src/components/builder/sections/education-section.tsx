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
import type { EducationEntry } from "@/lib/cv-types";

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
          placeholder="GPA, honors, relevant coursework..."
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
}: {
  start_date?: string;
  end_date?: string;
}) {
  const warnings = useContentWarnings({
    dates: { start_date, end_date },
  });
  return <ContentWarningBadge warnings={warnings} />;
}

// ---------- Main component ----------

interface EducationSectionProps {
  data?: EducationEntry[];
  onUpdate: (data: EducationEntry[]) => void;
}

export function EducationSection({
  data,
  onUpdate,
}: EducationSectionProps) {
  const entries = data ?? [];
  const [improvingBullet, setImprovingBullet] = useState<{
    entryId: string;
    bulletIndex: number;
  } | null>(null);

  const addEntry = useCallback(() => {
    const newEntry: EducationEntry = {
      id: crypto.randomUUID(),
      institution: "",
      degree: "",
      field: "",
      start_date: "",
      end_date: "",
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
    (id: string, field: keyof EducationEntry, value: unknown) => {
      onUpdate(
        entries.map((e) => (e.id === id ? { ...e, [field]: value } : e))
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
        <h2 className="text-xl font-semibold">Education</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add your educational background, starting with the most recent.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No education entries yet. Click &quot;Add Education&quot; to get
            started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, idx) => (
            <Card key={entry.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <span className="text-sm font-medium text-muted-foreground">
                    Education {idx + 1}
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
                    <Label>Institution</Label>
                    <Input
                      value={entry.institution ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "institution", e.target.value)
                      }
                      placeholder="MIT"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Degree</Label>
                    <Input
                      value={entry.degree ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "degree", e.target.value)
                      }
                      placeholder="Bachelor of Science"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Field of Study</Label>
                    <Input
                      value={entry.field ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "field", e.target.value)
                      }
                      placeholder="Computer Science"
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
                    />
                  </div>
                </div>

                {/* Date warnings */}
                <DateWarnings
                  start_date={entry.start_date}
                  end_date={entry.end_date}
                />

                {/* Bullets */}
                <div className="mt-4 space-y-2">
                  <Label>Additional Details</Label>
                  {(entry.bullets ?? []).map((bullet, bIdx) => (
                    <BulletRow
                      key={bIdx}
                      bullet={bullet}
                      entryId={entry.id}
                      bulletIndex={bIdx}
                      context={{
                        institution: entry.institution ?? "",
                        degree: entry.degree ?? "",
                        field: entry.field ?? "",
                        section: "education",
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
          ))}
        </div>
      )}

      <Button variant="outline" onClick={addEntry}>
        <Plus className="h-4 w-4" />
        Add Education
      </Button>
    </div>
  );
}
