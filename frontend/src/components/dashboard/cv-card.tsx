"use client";

import { useRouter } from "next/navigation";
import type { CVResponse } from "@/lib/api";
import { formatRelativeTime } from "@/lib/utils";
import { getTemplate } from "@/lib/templates";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { FileText, Copy, Trash2, Briefcase } from "lucide-react";

interface CVCardProps {
  cv: CVResponse;
  onDuplicate: (cvId: string) => void;
  onDelete: (cvId: string) => void;
  duplicating: boolean;
}

export function CVCard({ cv, onDuplicate, onDelete, duplicating }: CVCardProps) {
  const router = useRouter();
  const templateName = getTemplate(cv.template_id)?.meta.name;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">{cv.title}</span>
        </CardTitle>
        {cv.target_role && (
          <CardDescription className="flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{cv.target_role}</span>
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="flex-1 space-y-1 text-sm text-muted-foreground">
        {templateName && <p>{templateName}</p>}
        <p>Last edited {formatRelativeTime(cv.updated_at)}</p>
      </CardContent>

      <CardFooter className="gap-2">
        <Button
          size="sm"
          onClick={() => router.push(`/builder/${cv.id}`)}
        >
          Edit
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onDuplicate(cv.id)}
          disabled={duplicating}
          title="Duplicate"
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onDelete(cv.id)}
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
