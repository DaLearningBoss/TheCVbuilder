"use client";

import { useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { BulletImprover } from "@/components/builder/bullet-improver";
import type { ProjectEntry } from "@/lib/cv-types";

const MD_SYNTAX = /[*_`\[]/;

interface ProjectsSectionProps {
  data?: ProjectEntry[];
  onUpdate: (data: ProjectEntry[]) => void;
}

export function ProjectsSection({
  data,
  onUpdate,
}: ProjectsSectionProps) {
  const entries = data ?? [];
  const [improvingBullet, setImprovingBullet] = useState<{
    entryId: string;
    bulletIndex: number;
  } | null>(null);

  const addEntry = useCallback(() => {
    const newEntry: ProjectEntry = {
      id: crypto.randomUUID(),
      name: "",
      url: "",
      description: "",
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
    (id: string, field: keyof ProjectEntry, value: unknown) => {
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
        <h2 className="text-xl font-semibold">Projects</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Showcase personal or professional projects that demonstrate your
          skills.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No projects yet. Click &quot;Add Project&quot; to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, idx) => (
            <Card key={entry.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <span className="text-sm font-medium text-muted-foreground">
                    Project {idx + 1}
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
                    <Label>Project Name</Label>
                    <Input
                      value={entry.name ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "name", e.target.value)
                      }
                      placeholder="Open Source CLI Tool"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>URL (optional)</Label>
                    <Input
                      type="url"
                      value={entry.url ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "url", e.target.value)
                      }
                      placeholder="https://github.com/user/project"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label>Description</Label>
                    <textarea
                      value={entry.description ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "description", e.target.value)
                      }
                      placeholder="Brief description of the project, technologies used, and your role..."
                      rows={3}
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                    />
                  </div>
                </div>

                {/* Bullets */}
                <div className="mt-4 space-y-2">
                  <Label>Key Highlights</Label>
                  {(entry.bullets ?? []).map((bullet, bIdx) => (
                    <div key={bIdx}>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground text-xs mt-0.5">
                          -
                        </span>
                        <Input
                          value={bullet}
                          onChange={(e) =>
                            updateBullet(entry.id, bIdx, e.target.value)
                          }
                          placeholder="Highlight a key feature or outcome..."
                          className="flex-1"
                        />
                        {bullet.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              setImprovingBullet({ entryId: entry.id, bulletIndex: bIdx })
                            }
                            className="p-1 rounded hover:bg-accent transition-colors"
                            aria-label="Improve bullet with AI"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeBullet(entry.id, bIdx)}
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
                      {improvingBullet?.entryId === entry.id &&
                        improvingBullet.bulletIndex === bIdx && (
                          <BulletImprover
                            bullet={bullet}
                            context={{
                              project_name: entry.name ?? "",
                              section: "projects",
                            }}
                            onAccept={(text) => {
                              updateBullet(entry.id, bIdx, text);
                              setImprovingBullet(null);
                            }}
                            onClose={() => setImprovingBullet(null)}
                          />
                        )}
                    </div>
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
        Add Project
      </Button>
    </div>
  );
}
