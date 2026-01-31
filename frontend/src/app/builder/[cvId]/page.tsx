"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { getCV, type CVResponse } from "@/lib/api";
import {
  CV_SECTIONS,
  SECTION_LABELS,
  type CVContent,
  type SectionKey,
  type ExperienceEntry,
  type EducationEntry,
  type CertificationEntry,
  type ProjectEntry,
} from "@/lib/cv-types";
import { useAutosave } from "@/hooks/use-autosave";
import { useLocalBackup } from "@/hooks/use-local-backup";
import { BuilderStepper } from "@/components/builder/builder-stepper";
import { BuilderProgress } from "@/components/builder/builder-progress";
import { PersonalDetailsSection } from "@/components/builder/sections/personal-details";
import { SummarySection } from "@/components/builder/sections/summary-section";
import { SkillsSection } from "@/components/builder/sections/skills-section";
import { ExperienceSection } from "@/components/builder/sections/experience-section";
import { EducationSection } from "@/components/builder/sections/education-section";
import { CertificationsSection } from "@/components/builder/sections/certifications-section";
import { ProjectsSection } from "@/components/builder/sections/projects-section";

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
  const [sectionOrder, setSectionOrder] = useState<string[]>([
    ...CV_SECTIONS,
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);

  // Hooks
  const { recoveredContent, clearBackup, hasBackup } = useLocalBackup(
    cvId,
    content
  );
  const { saveStatus } = useAutosave(cvId, content, sectionOrder, {
    onSaveSuccess: clearBackup,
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
        setContent((data.content as CVContent) || {});
        if (data.section_order && data.section_order.length > 0) {
          setSectionOrder(data.section_order);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load CV");
      })
      .finally(() => setLoading(false));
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

  // Update handler for section forms
  const handleSectionUpdate = useCallback(
    (sectionKey: SectionKey, data: unknown) => {
      setContent((prev) => ({
        ...prev,
        [sectionKey]: data,
      }));
    },
    []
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

  // Compute completed steps
  const completedSteps = new Set<number>();
  CV_SECTIONS.forEach((key, index) => {
    if (isSectionComplete(key, content)) {
      completedSteps.add(index);
    }
  });

  // Step click handler
  const handleStepClick = (index: number) => {
    if (index >= 0 && index < CV_SECTIONS.length) {
      setCurrentStep(index);
    }
  };

  // Render current section form
  function renderSection() {
    const sectionKey = CV_SECTIONS[currentStep];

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
              Step {currentStep + 1} of {CV_SECTIONS.length}:{" "}
              {SECTION_LABELS[CV_SECTIONS[currentStep]]}
            </p>
          </div>
          <div className="flex items-center gap-4">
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
            total={CV_SECTIONS.length}
          />
        </div>
      </div>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-6 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Stepper sidebar */}
          <aside className="w-full md:w-[280px] shrink-0">
            <BuilderStepper
              steps={CV_SECTIONS}
              currentStep={currentStep}
              onStepClick={handleStepClick}
              completedSteps={completedSteps}
            />
          </aside>

          {/* Section content */}
          <div className="flex-1 min-w-0">{renderSection()}</div>
        </div>
      </div>
    </main>
  );
}
