"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { getCV, type CVResponse } from "@/lib/api";
import {
  CV_SECTIONS,
  type CVContent,
  type SectionKey,
  type SectionMetaMap,
  getSectionLabel,
  type ExperienceEntry,
  type EducationEntry,
  type CertificationEntry,
  type ProjectEntry,
} from "@/lib/cv-types";
import { useAutosave } from "@/hooks/use-autosave";
import { useUndoRedo } from "@/hooks/use-undo-redo";
import { useLocalBackup } from "@/hooks/use-local-backup";
import { SectionManager } from "@/components/builder/section-manager";
import { BuilderProgress } from "@/components/builder/builder-progress";
import { PersonalDetailsSection } from "@/components/builder/sections/personal-details";
import { SummarySection } from "@/components/builder/sections/summary-section";
import { SkillsSection } from "@/components/builder/sections/skills-section";
import { ExperienceSection } from "@/components/builder/sections/experience-section";
import { EducationSection } from "@/components/builder/sections/education-section";
import { CertificationsSection } from "@/components/builder/sections/certifications-section";
import { ProjectsSection } from "@/components/builder/sections/projects-section";
import { PreviewPanel } from "@/components/builder/preview-panel";
import { TemplateDrawer } from "@/components/builder/template-drawer";
import { JDTailoringDrawer } from "@/components/builder/jd-tailoring-drawer";
import { ImportCVDrawer } from "@/components/builder/import-cv-drawer";
import type { TemplateCustomization } from "@/lib/templates";
import { ExportMenu } from "@/components/builder/export-menu";
import { Undo2, Redo2, Palette, Target, Upload } from "lucide-react";

// ---------- Completion checks ----------

function isSectionComplete(key: SectionKey, content: CVContent): boolean {
  switch (key) {
    case "personal_details": {
      const pd = content.personal_details;
      return !!(pd?.full_name && pd?.email);
    }
    case "summary": {
      const s = content.summary;
      return !!(s?.text && s.text.length > 0);
    }
    case "experience": {
      const exp = content.experience;
      return !!(
        exp &&
        exp.length > 0 &&
        exp.some((e: ExperienceEntry) => e.company && e.title)
      );
    }
    case "education": {
      const edu = content.education;
      return !!(
        edu &&
        edu.length > 0 &&
        edu.some((e: EducationEntry) => e.institution && e.degree)
      );
    }
    case "skills": {
      const sk = content.skills;
      return !!(sk?.items && sk.items.length > 0);
    }
    case "certifications": {
      const cert = content.certifications;
      return !!(
        cert &&
        cert.length > 0 &&
        cert.some((c: CertificationEntry) => c.name)
      );
    }
    case "projects": {
      const proj = content.projects;
      return !!(
        proj &&
        proj.length > 0 &&
        proj.some((p: ProjectEntry) => p.name)
      );
    }
    default:
      return false;
  }
}

// ---------- Save Status Indicator ----------

function SaveStatusIndicator({
  status,
}: {
  status: "idle" | "saving" | "saved" | "error";
}) {
  if (status === "idle") return null;

  const config = {
    saving: { text: "Saving...", className: "text-muted-foreground" },
    saved: { text: "All changes saved", className: "text-green-600" },
    error: { text: "Save failed", className: "text-destructive" },
  } as const;

  const { text, className } = config[status];

  return <span className={`text-xs font-medium ${className}`}>{text}</span>;
}

// ---------- Recovery Banner ----------

function RecoveryBanner({
  onRecover,
  onDismiss,
}: {
  onRecover: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="border-b bg-amber-50 px-6 py-3 dark:bg-amber-950/30">
      <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Unsaved changes recovered from your browser.
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={onRecover}
            className="rounded-md bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700 transition-colors"
          >
            Use recovered version
          </button>
          <button
            onClick={onDismiss}
            className="rounded-md border border-amber-300 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Builder Page ----------

export default function BuilderPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const cvId = params.cvId as string;

  const [cvData, setCvData] = useState<CVResponse | null>(null);
  const [content, setContent] = useState<CVContent>({});
  const [sectionOrder, setSectionOrder] = useState<SectionKey[]>([
    ...CV_SECTIONS,
  ]);
  const [sectionMeta, setSectionMeta] = useState<SectionMetaMap>({});
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);
  const [templateId, setTemplateId] = useState<string>("corporate-classic");
  const [templateCustomization, setTemplateCustomization] = useState<TemplateCustomization>({});
  const [isTemplateDrawerOpen, setIsTemplateDrawerOpen] = useState(false);
  const [isJDDrawerOpen, setIsJDDrawerOpen] = useState(false);
  const [isImportDrawerOpen, setIsImportDrawerOpen] = useState(false);

  // Compute visible sections (exclude hidden)
  const visibleSections = useMemo(
    () => sectionOrder.filter((key) => !sectionMeta[key]?.hidden),
    [sectionOrder, sectionMeta]
  );

  // Undo/redo flag: prevents pushing restored state back onto the stack
  const isUndoRedoRef = useRef(false);

  // Snapshot debounce: only push a snapshot at most once per second for content edits
  const lastSnapshotRef = useRef(0);

  // Undo/Redo hook
  const { pushState, syncCurrent, undo, redo, canUndo, canRedo } = useUndoRedo({
    maxHistory: 50,
    onUndo: (state) => {
      isUndoRedoRef.current = true;
      setContent(state.content);
      setSectionOrder(state.sectionOrder);
      setSectionMeta(state.sectionMeta);
      setTemplateId(state.templateId);
      setTemplateCustomization(state.templateCustomization);
      // Reset flag on next tick to allow future pushes
      setTimeout(() => { isUndoRedoRef.current = false; }, 0);
    },
    onRedo: (state) => {
      isUndoRedoRef.current = true;
      setContent(state.content);
      setSectionOrder(state.sectionOrder);
      setSectionMeta(state.sectionMeta);
      setTemplateId(state.templateId);
      setTemplateCustomization(state.templateCustomization);
      setTimeout(() => { isUndoRedoRef.current = false; }, 0);
    },
  });

  // Hooks
  const { recoveredContent, clearBackup } = useLocalBackup(cvId, content);
  const { saveStatus } = useAutosave(cvId, content, sectionOrder as string[], {
    onSaveSuccess: clearBackup,
    sectionMeta,
    templateId,
    templateCustomization,
    title: cvData?.title,
  });

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  // Load CV data
  useEffect(() => {
    if (!user || !cvId) return;

    setLoading(true);
    setError(null);

    getCV(cvId)
      .then((data) => {
        setCvData(data);
        const loadedContent = (data.content as CVContent) || {};
        const loadedOrder =
          data.section_order && data.section_order.length > 0
            ? (data.section_order as SectionKey[])
            : [...CV_SECTIONS];
        const loadedMeta =
          data.section_meta && Object.keys(data.section_meta).length > 0
            ? (data.section_meta as SectionMetaMap)
            : {};

        const loadedTemplateId = data.template_id || "corporate-classic";
        const loadedTemplateCustomization =
          (data.template_customization as TemplateCustomization) || {};

        setContent(loadedContent);
        setSectionOrder(loadedOrder);
        setSectionMeta(loadedMeta);
        setTemplateId(loadedTemplateId);
        setTemplateCustomization(loadedTemplateCustomization);

        // Set initial baseline for undo history
        pushState({
          content: loadedContent,
          sectionOrder: loadedOrder,
          sectionMeta: loadedMeta,
          templateId: loadedTemplateId,
          templateCustomization: loadedTemplateCustomization,
        });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load CV");
      })
      .finally(() => setLoading(false));
    // pushState is stable (useCallback with stable deps) -- only re-fetch on user/cvId change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, cvId]);

  // Show recovery banner if backup exists and differs from server data
  useEffect(() => {
    if (recoveredContent && !loading && cvData) {
      const serverJson = JSON.stringify(cvData.content || {});
      const backupJson = JSON.stringify(recoveredContent);
      if (serverJson !== backupJson) {
        setShowRecoveryBanner(true);
      } else {
        // Backup matches server -- clear it silently
        clearBackup();
      }
    }
    // Only run when recovery data or loading state changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recoveredContent, loading]);

  // Keep undo/redo currentRef in sync with actual React state
  // This ensures redo works correctly after edits
  useEffect(() => {
    if (!isUndoRedoRef.current) {
      syncCurrent({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
    }
  }, [content, sectionOrder, sectionMeta, templateId, templateCustomization, syncCurrent]);

  // Auto-update CV title from personal details name
  useEffect(() => {
    const name = content.personal_details?.full_name?.trim();
    if (name && cvData && cvData.title !== `${name}'s CV`) {
      setCvData((prev) => prev ? { ...prev, title: `${name}'s CV` } : prev);
    }
  }, [content.personal_details?.full_name, cvData]);

  // Update handler for section forms (with debounced undo snapshots)
  const handleSectionUpdate = useCallback(
    (sectionKey: SectionKey, data: unknown) => {
      // Push a snapshot if >1s since last one and not from undo/redo
      if (!isUndoRedoRef.current) {
        const now = Date.now();
        if (now - lastSnapshotRef.current > 1000) {
          lastSnapshotRef.current = now;
          pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
        }
      }
      setContent((prev) => ({
        ...prev,
        [sectionKey]: data,
      }));
    },
    [content, sectionOrder, sectionMeta, templateId, templateCustomization, pushState]
  );

  // Recovery handlers
  const handleRecover = useCallback(() => {
    if (recoveredContent) {
      setContent(recoveredContent);
    }
    setShowRecoveryBanner(false);
  }, [recoveredContent]);

  const handleDismissRecovery = useCallback(() => {
    clearBackup();
    setShowRecoveryBanner(false);
  }, [clearBackup]);

  // Import merge handler — pushes undo snapshot then merges imported sections
  const handleImportContent = useCallback(
    (importedContent: CVContent) => {
      pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
      setContent((prev) => ({ ...prev, ...importedContent }));
    },
    [content, sectionOrder, sectionMeta, templateId, templateCustomization, pushState]
  );

  // Section management handlers
  const handleReorder = useCallback(
    (newOrder: SectionKey[]) => {
      // Snapshot before reorder for undo
      if (!isUndoRedoRef.current) {
        pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
      }
      setSectionOrder(newOrder);
    },
    [content, sectionOrder, sectionMeta, templateId, templateCustomization, pushState]
  );

  const handleToggleVisibility = useCallback(
    (key: SectionKey) => {
      // Snapshot before toggling for undo
      if (!isUndoRedoRef.current) {
        pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
      }
      setSectionMeta((prev) => {
        const current = prev[key] || {};
        const updated = { ...prev, [key]: { ...current, hidden: !current.hidden } };
        // If currently viewing a hidden section, reset step
        return updated;
      });
      // If the section being hidden is the current visible section, adjust step
      const visibleIndex = visibleSections.indexOf(key);
      if (visibleIndex === currentStep && !sectionMeta[key]?.hidden) {
        // Section is being hidden, adjust currentStep
        setCurrentStep((prev) => Math.max(0, prev > 0 ? prev - 1 : 0));
      }
    },
    [visibleSections, currentStep, sectionMeta, content, sectionOrder, templateId, templateCustomization, pushState]
  );

  const handleRename = useCallback((key: SectionKey, newLabel: string) => {
    // Snapshot before renaming for undo
    if (!isUndoRedoRef.current) {
      pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
    }
    setSectionMeta((prev) => {
      const current = prev[key] || {};
      if (!newLabel) {
        // Clear custom label
        const { customLabel, ...rest } = current;
        // If no other meta, remove the key entirely
        if (Object.keys(rest).length === 0 || (Object.keys(rest).length === 1 && !rest.hidden)) {
          const updated = { ...prev, [key]: rest };
          // Clean up empty entries
          if (Object.keys(rest).length === 0) {
            const { [key]: _, ...remaining } = updated;
            return remaining as SectionMetaMap;
          }
          return updated;
        }
        return { ...prev, [key]: rest };
      }
      return { ...prev, [key]: { ...current, customLabel: newLabel } };
    });
  }, [content, sectionOrder, sectionMeta, templateId, templateCustomization, pushState]);

  // Compute completed steps (using sectionOrder indices)
  const completedSteps = new Set<number>();
  sectionOrder.forEach((key, index) => {
    if (isSectionComplete(key, content)) {
      completedSteps.add(index);
    }
  });

  // Step click handler (navigates within visible sections)
  const handleStepClick = (index: number) => {
    if (index >= 0 && index < visibleSections.length) {
      setCurrentStep(index);
    }
  };

  // Render current section form based on visible sections
  function renderSection() {
    const sectionKey = visibleSections[currentStep];
    if (!sectionKey) return null;

    switch (sectionKey) {
      case "personal_details":
        return (
          <PersonalDetailsSection
            data={content.personal_details}
            onUpdate={(data) => handleSectionUpdate("personal_details", data)}
          />
        );
      case "summary":
        return (
          <SummarySection
            data={content.summary}
            onUpdate={(data) => handleSectionUpdate("summary", data)}
          />
        );
      case "skills":
        return (
          <SkillsSection
            data={content.skills}
            onUpdate={(data) => handleSectionUpdate("skills", data)}
          />
        );
      case "experience":
        return (
          <ExperienceSection
            data={content.experience}
            onUpdate={(data) => handleSectionUpdate("experience", data)}
          />
        );
      case "education":
        return (
          <EducationSection
            data={content.education}
            onUpdate={(data) => handleSectionUpdate("education", data)}
          />
        );
      case "certifications":
        return (
          <CertificationsSection
            data={content.certifications}
            onUpdate={(data) => handleSectionUpdate("certifications", data)}
          />
        );
      case "projects":
        return (
          <ProjectsSection
            data={content.projects}
            onUpdate={(data) => handleSectionUpdate("projects", data)}
          />
        );
      default:
        return null;
    }
  }

  // Loading states
  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    );
  }

  if (!user) return null; // Redirecting to login

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-destructive">{error}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="text-sm text-primary underline"
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  const currentSectionKey = visibleSections[currentStep];

  return (
    <main className="min-h-screen bg-background">
      {/* Recovery Banner */}
      {showRecoveryBanner && (
        <RecoveryBanner
          onRecover={handleRecover}
          onDismiss={handleDismissRecovery}
        />
      )}

      {/* Header */}
      <header className="border-b px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">
              {cvData?.title || "Untitled CV"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Step {currentStep + 1} of {visibleSections.length}:{" "}
              {currentSectionKey
                ? getSectionLabel(currentSectionKey, sectionMeta)
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                onClick={() => undo()}
                disabled={!canUndo}
                className="rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => redo()}
                disabled={!canRedo}
                className="rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => setIsImportDrawerOpen(true)}
              className="rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Import CV"
              aria-label="Import CV"
            >
              <Upload className="h-4 w-4" />
            </button>
            <ExportMenu cvId={cvId} />
            <button
              onClick={() => setIsJDDrawerOpen(true)}
              className="rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Tailor to job description"
              aria-label="Tailor to job description"
            >
              <Target className="h-4 w-4" />
            </button>
            <button
              onClick={() => setIsTemplateDrawerOpen(true)}
              className="lg:hidden rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Templates"
              aria-label="Change template"
            >
              <Palette className="h-4 w-4" />
            </button>
            <SaveStatusIndicator status={saveStatus} />
            <button
              onClick={() => router.push("/dashboard")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="border-b px-6 py-3">
        <div className="mx-auto max-w-7xl">
          <BuilderProgress
            completed={completedSteps.size}
            total={visibleSections.length}
          />
        </div>
      </div>

      {/* Main content -- split screen */}
      <div className="mx-auto max-w-[1800px] px-6 py-6 flex-1 min-h-0">
        <div className="flex gap-6 h-full">
          {/* Left: Section manager + section form */}
          <div className="flex flex-col md:flex-row gap-6 w-full lg:w-1/2 min-w-0">
            <aside className="w-full md:w-[280px] shrink-0">
              <SectionManager
                sectionOrder={sectionOrder}
                sectionMeta={sectionMeta}
                currentStep={currentStep}
                completedSteps={completedSteps}
                onReorder={handleReorder}
                onToggleVisibility={handleToggleVisibility}
                onRename={handleRename}
                onStepClick={handleStepClick}
              />
            </aside>
            <div className="flex-1 min-w-0 overflow-y-auto">
              {renderSection()}
            </div>
          </div>

          {/* Right: Live preview (hidden on mobile/tablet, shown on lg+) */}
          <div className="hidden lg:flex lg:w-1/2 min-w-0 flex-col border rounded-lg overflow-hidden bg-muted/30">
            <PreviewPanel
              content={content}
              templateId={templateId}
              customization={templateCustomization}
              sectionOrder={sectionOrder}
              sectionMeta={sectionMeta}
              onOpenTemplateDrawer={() => setIsTemplateDrawerOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Import CV drawer overlay */}
      <ImportCVDrawer
        isOpen={isImportDrawerOpen}
        onClose={() => setIsImportDrawerOpen(false)}
        mode="merge"
        existingContent={content}
        onImport={handleImportContent}
      />

      {/* JD Tailoring drawer overlay */}
      <JDTailoringDrawer
        isOpen={isJDDrawerOpen}
        onClose={() => setIsJDDrawerOpen(false)}
        cvContent={content}
        targetRole={cvData?.target_role}
      />

      {/* Template drawer overlay */}
      <TemplateDrawer
        isOpen={isTemplateDrawerOpen}
        onClose={() => setIsTemplateDrawerOpen(false)}
        selectedTemplateId={templateId}
        customization={templateCustomization}
        onSelectTemplate={(id) => {
          if (!isUndoRedoRef.current) {
            pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
          }
          setTemplateId(id);
        }}
        onCustomizationChange={(custom) => {
          if (!isUndoRedoRef.current) {
            pushState({ content, sectionOrder, sectionMeta, templateId, templateCustomization });
          }
          setTemplateCustomization(custom);
        }}
      />
    </main>
  );
}
