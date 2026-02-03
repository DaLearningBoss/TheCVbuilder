"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { X, Crown, Sparkles, FileText, Wand2, Files } from "lucide-react";
import { Button } from "@/components/ui/button";

type FeatureType = "ai" | "docx" | "template" | "cv_limit";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  feature: FeatureType;
  templateName?: string;
}

const FEATURE_CONFIG: Record<
  FeatureType,
  {
    icon: typeof Crown;
    title: string;
    description: string;
    benefits: string[];
  }
> = {
  ai: {
    icon: Wand2,
    title: "AI Features Require Pro",
    description:
      "Unlock AI-powered bullet improvement, job description tailoring, and smart CV import.",
    benefits: [
      "AI bullet improvement with tone control",
      "Job description keyword analysis",
      "Smart CV import from PDF/DOCX",
      "Quality checks and suggestions",
    ],
  },
  docx: {
    icon: FileText,
    title: "DOCX Export Requires Pro",
    description:
      "Download your CV as an editable Word document for easy customization.",
    benefits: [
      "Editable DOCX format",
      "Compatible with Microsoft Word & Google Docs",
      "Unlimited PDF and DOCX exports",
      "Professional formatting preserved",
    ],
  },
  template: {
    icon: Sparkles,
    title: "Pro Template",
    description:
      "This premium template is available exclusively for Pro subscribers.",
    benefits: [
      "4 exclusive Pro templates",
      "Premium designs for every industry",
      "Stand out from the competition",
      "All customization options included",
    ],
  },
  cv_limit: {
    icon: Files,
    title: "CV Limit Reached",
    description:
      "Free accounts can create 1 CV. Upgrade to Pro for unlimited CVs.",
    benefits: [
      "Unlimited CVs",
      "Duplicate and customize for each application",
      "Tailor CVs for different roles",
      "Keep versions for different industries",
    ],
  },
};

export function UpgradeModal({
  isOpen,
  onClose,
  feature,
  templateName,
}: UpgradeModalProps) {
  const router = useRouter();
  const config = FEATURE_CONFIG[feature];
  const Icon = config.icon;

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      onClose();
    },
    [onClose]
  );

  const handleUpgrade = useCallback(() => {
    onClose();
    router.push("/settings");
  }, [onClose, router]);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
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

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-modal-title"
        className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-background p-6 shadow-lg"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Icon */}
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg">
            <Icon className="h-8 w-8 text-white" />
          </div>
        </div>

        {/* Title */}
        <h2
          id="upgrade-modal-title"
          className="mb-2 text-center text-xl font-semibold"
        >
          {feature === "template" && templateName
            ? `${templateName} is a Pro Template`
            : config.title}
        </h2>

        {/* Description */}
        <p className="mb-6 text-center text-sm text-muted-foreground">
          {config.description}
        </p>

        {/* Benefits list */}
        <ul className="mb-6 space-y-2">
          {config.benefits.map((benefit, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <Crown className="h-4 w-4 shrink-0 text-amber-500" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <Button onClick={handleUpgrade} className="w-full">
            <Crown className="mr-2 h-4 w-4" />
            Upgrade to Pro
          </Button>
          <Button variant="ghost" onClick={handleClose} className="w-full">
            Maybe later
          </Button>
        </div>
      </div>
    </>
  );
}
