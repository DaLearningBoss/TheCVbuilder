"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { X, Upload, FileText, Loader2, ArrowLeft, Check, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseCVFromText, parseCVFromFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { UpgradeModal } from "@/components/upgrade-modal";
import {
  CV_SECTIONS,
  SECTION_LABELS,
  type CVContent,
  type SectionKey,
} from "@/lib/cv-types";

type Step = "input" | "parsing" | "preview";
type InputTab = "paste" | "upload";

interface ImportCVDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "merge" | "create";
  existingContent?: CVContent;
  onImport: (content: CVContent) => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function getSectionSummary(key: SectionKey, content: CVContent): string {
  switch (key) {
    case "personal_details": {
      const pd = content.personal_details;
      if (!pd) return "No data";
      return [pd.full_name, pd.email, pd.phone, pd.location]
        .filter(Boolean)
        .join(" | ") || "No data";
    }
    case "summary": {
      const text = content.summary?.text;
      if (!text) return "No data";
      return text.length > 100 ? text.slice(0, 100) + "..." : text;
    }
    case "experience": {
      const exp = content.experience;
      if (!exp || exp.length === 0) return "No data";
      return `${exp.length} position${exp.length !== 1 ? "s" : ""}: ${exp.map(e => e.title || e.company).filter(Boolean).slice(0, 3).join(", ")}`;
    }
    case "education": {
      const edu = content.education;
      if (!edu || edu.length === 0) return "No data";
      return `${edu.length} entr${edu.length !== 1 ? "ies" : "y"}: ${edu.map(e => e.degree || e.institution).filter(Boolean).slice(0, 3).join(", ")}`;
    }
    case "skills": {
      const items = content.skills?.items;
      if (!items || items.length === 0) return "No data";
      return `${items.length} skill${items.length !== 1 ? "s" : ""}: ${items.slice(0, 5).join(", ")}${items.length > 5 ? "..." : ""}`;
    }
    case "certifications": {
      const certs = content.certifications;
      if (!certs || certs.length === 0) return "No data";
      return `${certs.length} certification${certs.length !== 1 ? "s" : ""}: ${certs.map(c => c.name).filter(Boolean).slice(0, 3).join(", ")}`;
    }
    case "projects": {
      const proj = content.projects;
      if (!proj || proj.length === 0) return "No data";
      return `${proj.length} project${proj.length !== 1 ? "s" : ""}: ${proj.map(p => p.name).filter(Boolean).slice(0, 3).join(", ")}`;
    }
    default:
      return "No data";
  }
}

function hasSectionData(key: SectionKey, content: CVContent): boolean {
  switch (key) {
    case "personal_details":
      return !!(content.personal_details && Object.values(content.personal_details).some(Boolean));
    case "summary":
      return !!(content.summary?.text);
    case "experience":
      return !!(content.experience && content.experience.length > 0);
    case "education":
      return !!(content.education && content.education.length > 0);
    case "skills":
      return !!(content.skills?.items && content.skills.items.length > 0);
    case "certifications":
      return !!(content.certifications && content.certifications.length > 0);
    case "projects":
      return !!(content.projects && content.projects.length > 0);
    default:
      return false;
  }
}

export function ImportCVDrawer({
  isOpen,
  onClose,
  mode,
  existingContent,
  onImport,
}: ImportCVDrawerProps) {
  const { isPro } = useAuth();
  const [step, setStep] = useState<Step>("input");
  const [inputTab, setInputTab] = useState<InputTab>("paste");
  const [pasteText, setPasteText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsedContent, setParsedContent] = useState<CVContent | null>(null);
  const [selectedSections, setSelectedSections] = useState<Set<SectionKey>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when drawer opens
  useEffect(() => {
    if (isOpen) {
      setStep("input");
      setInputTab("paste");
      setPasteText("");
      setSelectedFile(null);
      setError(null);
      setParsedContent(null);
      setSelectedSections(new Set());
      setIsDragging(false);
    }
  }, [isOpen]);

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

  const validateFile = (file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return "Unsupported file type. Please upload a PDF or DOCX file.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File is too large. Maximum size is 5 MB.";
    }
    return null;
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const err = validateFile(file);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateFile(file);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleParse = async () => {
    // Check if user is Pro before parsing (AI feature)
    if (!isPro) {
      setUpgradeModalOpen(true);
      return;
    }

    setError(null);
    setStep("parsing");

    try {
      let result;
      if (inputTab === "paste") {
        result = await parseCVFromText(pasteText);
      } else if (selectedFile) {
        result = await parseCVFromFile(selectedFile);
      } else {
        setError("No input provided.");
        setStep("input");
        return;
      }

      const content = result.parsed_content as CVContent;

      // Check if we got any meaningful data
      const hasAnyData = CV_SECTIONS.some((key) => hasSectionData(key, content));
      if (!hasAnyData) {
        setError("Could not extract meaningful data from the input. Please try with different text or file.");
        setStep("input");
        return;
      }

      setParsedContent(content);

      // Pre-select sections that have data
      const withData = new Set<SectionKey>();
      for (const key of CV_SECTIONS) {
        if (hasSectionData(key, content)) {
          withData.add(key);
        }
      }
      setSelectedSections(withData);
      setStep("preview");
    } catch (err: unknown) {
      // Handle Pro required error
      const apiError = err as { status?: number; body?: { error?: string } };
      if (apiError?.status === 403 && apiError?.body?.error === "pro_required") {
        setUpgradeModalOpen(true);
        setStep("input");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
        setStep("input");
      }
    }
  };

  const handleToggleSection = (key: SectionKey) => {
    setSelectedSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleImportSelected = () => {
    if (!parsedContent) return;

    const importedContent: Partial<CVContent> = {};
    for (const key of selectedSections) {
      const value = parsedContent[key];
      if (value !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (importedContent as any)[key] = value;
      }
    }

    onImport(importedContent as CVContent);
    onClose();
  };

  const canParse =
    inputTab === "paste"
      ? pasteText.trim().length >= 50
      : selectedFile !== null;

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
        aria-labelledby="import-drawer-title"
        className="fixed right-0 top-0 z-50 flex h-full w-[520px] max-w-[90vw] flex-col bg-background shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 shrink-0">
          <div className="flex items-center gap-2">
            {step === "preview" && (
              <button
                type="button"
                onClick={() => setStep("input")}
                className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Back to input"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 id="import-drawer-title" className="text-lg font-semibold">
              Import CV
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="Close import drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* Step 1: Input */}
          {step === "input" && (
            <div className="space-y-4">
              {/* Tab switcher */}
              <div className="flex rounded-md border p-1 gap-1">
                <button
                  type="button"
                  className={`flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-colors ${
                    inputTab === "paste"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => { setInputTab("paste"); setError(null); }}
                >
                  Paste Text
                </button>
                <button
                  type="button"
                  className={`flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-colors ${
                    inputTab === "upload"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => { setInputTab("upload"); setError(null); }}
                >
                  Upload File
                </button>
              </div>

              {/* Paste text tab */}
              {inputTab === "paste" && (
                <div className="space-y-2">
                  <label
                    htmlFor="cv-paste-textarea"
                    className="text-sm font-medium leading-none"
                  >
                    Paste your CV text
                  </label>
                  <textarea
                    id="cv-paste-textarea"
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="Paste the full text content of your CV/resume here..."
                    className="flex min-h-[240px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-y"
                    rows={10}
                  />
                  {pasteText.trim().length > 0 && pasteText.trim().length < 50 && (
                    <p className="text-xs text-muted-foreground">
                      Please paste at least 50 characters of CV text.
                    </p>
                  )}
                </div>
              )}

              {/* Upload file tab */}
              {inputTab === "upload" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">
                    Upload a CV file
                  </label>
                  <div
                    className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 transition-colors cursor-pointer ${
                      isDragging
                        ? "border-primary bg-primary/5"
                        : selectedFile
                          ? "border-green-400 bg-green-50/50"
                          : "border-muted-foreground/25 hover:border-muted-foreground/50"
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleFileDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {selectedFile ? (
                      <>
                        <FileText className="h-8 w-8 text-green-600" />
                        <div className="text-center">
                          <p className="text-sm font-medium">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(0)} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                          }}
                          className="text-xs text-muted-foreground hover:text-foreground underline"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-muted-foreground/50" />
                        <div className="text-center">
                          <p className="text-sm">
                            Drop a file here or{" "}
                            <span className="text-primary font-medium">browse</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            PDF or DOCX, max 5 MB
                          </p>
                        </div>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              {/* Parse button */}
              <Button
                onClick={handleParse}
                disabled={!canParse}
                className="w-full"
              >
                {!isPro ? (
                  <Crown className="h-4 w-4" />
                ) : (
                  <Loader2 className="h-4 w-4 hidden" />
                )}
                {!isPro ? "Parse CV (Pro)" : "Parse CV"}
              </Button>
            </div>
          )}

          {/* Step 2: Parsing */}
          {step === "parsing" && (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Analyzing your CV...</p>
            </div>
          )}

          {/* Step 3: Preview */}
          {step === "preview" && parsedContent && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Select the sections you want to import
                {mode === "merge" ? " into your current CV" : ""}.
              </p>

              <div className="space-y-2">
                {CV_SECTIONS.map((key) => {
                  const hasData = hasSectionData(key, parsedContent);
                  if (!hasData) return null;

                  const isSelected = selectedSections.has(key);
                  const existingHasData = existingContent
                    ? hasSectionData(key, existingContent)
                    : false;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleSection(key)}
                      className={`w-full text-left rounded-lg border p-4 transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/30"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {SECTION_LABELS[key]}
                            </span>
                            {mode === "merge" && existingHasData && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
                                Will replace existing
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 truncate">
                            {getSectionSummary(key, parsedContent)}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <Button
                onClick={handleImportSelected}
                disabled={selectedSections.size === 0}
                className="w-full"
              >
                Import Selected ({selectedSections.size})
              </Button>
            </div>
          )}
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
