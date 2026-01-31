"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";
import type { CertificationEntry } from "@/lib/cv-types";

interface CertificationsSectionProps {
  data?: CertificationEntry[];
  onUpdate: (data: CertificationEntry[]) => void;
}

export function CertificationsSection({
  data,
  onUpdate,
}: CertificationsSectionProps) {
  const entries = data ?? [];

  const addEntry = useCallback(() => {
    const newEntry: CertificationEntry = {
      id: crypto.randomUUID(),
      name: "",
      issuer: "",
      date: "",
      url: "",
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
    (id: string, field: keyof CertificationEntry, value: string) => {
      onUpdate(
        entries.map((e) => (e.id === id ? { ...e, [field]: value } : e))
      );
    },
    [entries, onUpdate]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Certifications</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add professional certifications, licenses, or credentials.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No certifications yet. Click &quot;Add Certification&quot; to get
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
                    Certification {idx + 1}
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
                    <Label>Certification Name</Label>
                    <Input
                      value={entry.name ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "name", e.target.value)
                      }
                      placeholder="AWS Solutions Architect"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Issuing Organization</Label>
                    <Input
                      value={entry.issuer ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "issuer", e.target.value)
                      }
                      placeholder="Amazon Web Services"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Date Obtained</Label>
                    <Input
                      type="month"
                      value={entry.date ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "date", e.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Credential URL (optional)</Label>
                    <Input
                      type="url"
                      value={entry.url ?? ""}
                      onChange={(e) =>
                        updateEntry(entry.id, "url", e.target.value)
                      }
                      placeholder="https://verify.example.com/cert/123"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Button variant="outline" onClick={addEntry}>
        <Plus className="h-4 w-4" />
        Add Certification
      </Button>
    </div>
  );
}
