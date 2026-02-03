"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Download, Eye, FileText, File, ChevronDown, Loader2, Crown } from "lucide-react";
import { downloadPDF, downloadDOCX, previewPDF } from "@/lib/export";
import { useAuth } from "@/lib/auth";
import { UpgradeModal } from "@/components/upgrade-modal";

interface ExportMenuProps {
  cvId: string;
}

export function ExportMenu({ cvId }: ExportMenuProps) {
  const { isPro } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Auto-dismiss error after 4 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen]);

  const handleAction = useCallback(
    async (action: () => Promise<void>) => {
      setIsOpen(false);
      setError(null);
      setIsExporting(true);
      try {
        await action();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Export failed");
      } finally {
        setIsExporting(false);
      }
    },
    [],
  );

  const handleDOCXClick = useCallback(() => {
    if (!isPro) {
      setIsOpen(false);
      setUpgradeModalOpen(true);
    } else {
      handleAction(() => downloadDOCX(cvId));
    }
  }, [isPro, handleAction, cvId]);

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isExporting}
        className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isExporting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        Export
        <ChevronDown className="h-3 w-3" />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1 w-48 rounded-md border bg-background shadow-lg">
          <div className="py-1">
            <button
              onClick={() => handleAction(() => previewPDF(cvId))}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
            >
              <Eye className="h-4 w-4 text-muted-foreground" />
              Preview as PDF
            </button>
            <button
              onClick={() => handleAction(() => downloadPDF(cvId))}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors"
            >
              <FileText className="h-4 w-4 text-muted-foreground" />
              Download PDF
            </button>
            <button
              onClick={handleDOCXClick}
              className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-accent transition-colors"
            >
              <span className="flex items-center gap-2">
                <File className="h-4 w-4 text-muted-foreground" />
                Download DOCX
              </span>
              {!isPro && (
                <span className="flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  <Crown className="h-2.5 w-2.5" />
                  Pro
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute right-0 z-50 mt-1 w-64 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Upgrade modal */}
      <UpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        feature="docx"
      />
    </div>
  );
}
