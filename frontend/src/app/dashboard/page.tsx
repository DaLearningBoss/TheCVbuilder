"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { createCV, listCVs, deleteCV, duplicateCV, updateCV } from "@/lib/api";
import type { CVResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CVCard } from "@/components/dashboard/cv-card";
import { ImportCVDrawer } from "@/components/builder/import-cv-drawer";
import { UpgradeModal } from "@/components/upgrade-modal";
import type { CVContent } from "@/lib/cv-types";
import { Plus, FileText, LogOut, Upload, Crown, Settings } from "lucide-react";

export default function DashboardPage() {
  const { user, isLoading, isPro, logout } = useAuth();
  const router = useRouter();
  const [cvs, setCvs] = useState<CVResponse[]>([]);
  const [loadingCvs, setLoadingCvs] = useState(true);
  const [creating, setCreating] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [isImportDrawerOpen, setIsImportDrawerOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<"cv_limit" | "ai">("cv_limit");

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      listCVs()
        .then(setCvs)
        .catch(() => setCvs([]))
        .finally(() => setLoadingCvs(false));
    }
  }, [user]);

  async function handleCreateCV() {
    if (creating) return;
    setCreating(true);
    try {
      const cv = await createCV();
      router.push(`/builder/${cv.id}`);
    } catch (error: unknown) {
      // Check for CV limit error
      const apiError = error as { status?: number; body?: { error?: string } };
      if (apiError?.status === 403 && apiError?.body?.error === "cv_limit_reached") {
        setUpgradeFeature("cv_limit");
        setUpgradeModalOpen(true);
      }
      setCreating(false);
    }
  }

  async function handleDuplicate(cvId: string) {
    if (duplicatingId) return;
    setDuplicatingId(cvId);
    try {
      const newCv = await duplicateCV(cvId);
      setCvs((prev) => [newCv, ...prev]);
    } catch (error: unknown) {
      // Check for CV limit error
      const apiError = error as { status?: number; body?: { error?: string } };
      if (apiError?.status === 403 && apiError?.body?.error === "cv_limit_reached") {
        setUpgradeFeature("cv_limit");
        setUpgradeModalOpen(true);
      }
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleDelete(cvId: string) {
    if (!window.confirm("Are you sure you want to delete this CV?")) return;
    try {
      await deleteCV(cvId);
      setCvs((prev) => prev.filter((cv) => cv.id !== cvId));
    } catch {
      // silently fail — CV may already be deleted
    }
  }

  async function handleImportCV(importedContent: CVContent) {
    if (importing) return;
    setImporting(true);
    try {
      const cv = await createCV("Imported CV");
      await updateCV(cv.id, { content: importedContent as Record<string, unknown> });
      router.push(`/builder/${cv.id}`);
    } catch (error: unknown) {
      const apiError = error as { status?: number; body?: { error?: string } };
      if (apiError?.status === 403) {
        if (apiError?.body?.error === "cv_limit_reached") {
          setUpgradeFeature("cv_limit");
        } else if (apiError?.body?.error === "pro_required") {
          setUpgradeFeature("ai");
        }
        setUpgradeModalOpen(true);
      }
      setImporting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    );
  }

  if (!user) return null;

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">My CVs</h1>
              <p className="text-sm text-muted-foreground">
                Welcome, {user.full_name || user.email}
              </p>
            </div>
            <Badge variant={isPro ? "default" : "secondary"} className="h-fit">
              {isPro ? (
                <>
                  <Crown className="mr-1 h-3 w-3" />
                  Pro
                </>
              ) : (
                "Free"
              )}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setIsImportDrawerOpen(true)}
              disabled={importing}
            >
              <Upload className="h-4 w-4" />
              {importing ? "Importing..." : "Import CV"}
            </Button>
            <Button onClick={handleCreateCV} disabled={creating}>
              <Plus className="h-4 w-4" />
              {creating ? "Creating..." : "New CV"}
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => router.push("/settings")}
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={logout} title="Log out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        {loadingCvs ? (
          <p className="text-muted-foreground">Loading your CVs...</p>
        ) : cvs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <FileText className="h-16 w-16 text-muted-foreground/50" />
            <div className="text-center">
              <p className="text-lg font-medium">No CVs yet</p>
              <p className="text-sm text-muted-foreground">
                Create your first CV to get started
              </p>
            </div>
            <Button onClick={handleCreateCV} disabled={creating}>
              <Plus className="h-4 w-4" />
              {creating ? "Creating..." : "Create your first CV"}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cvs.map((cv) => (
              <CVCard
                key={cv.id}
                cv={cv}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
                duplicating={duplicatingId === cv.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Import CV drawer */}
      <ImportCVDrawer
        isOpen={isImportDrawerOpen}
        onClose={() => setIsImportDrawerOpen(false)}
        mode="create"
        onImport={handleImportCV}
      />

      {/* Upgrade modal */}
      <UpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        feature={upgradeFeature}
      />
    </main>
  );
}
