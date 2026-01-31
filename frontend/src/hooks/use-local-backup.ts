"use client";

import { useEffect, useRef, useState } from "react";
import type { CVContent } from "@/lib/cv-types";

interface LocalBackup {
  content: CVContent;
  savedAt: number;
}

/**
 * localStorage backup and recovery hook.
 *
 * - Saves content to localStorage every 1 second (throttled)
 * - On mount, checks if a backup exists and exposes it for recovery
 * - clearBackup() removes the localStorage entry (call after successful server save)
 */
export function useLocalBackup(
  cvId: string | null,
  content: CVContent
): {
  recoveredContent: CVContent | null;
  clearBackup: () => void;
  hasBackup: boolean;
} {
  const [recoveredContent, setRecoveredContent] = useState<CVContent | null>(
    null
  );
  const [hasBackup, setHasBackup] = useState(false);

  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastWriteRef = useRef<number>(0);
  const initialLoadDoneRef = useRef(false);

  const storageKey = cvId ? `cv-backup-${cvId}` : null;

  // On mount: check for existing backup
  useEffect(() => {
    if (!storageKey) return;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const backup: LocalBackup = JSON.parse(raw);
        if (backup.content && typeof backup.savedAt === "number") {
          setRecoveredContent(backup.content);
          setHasBackup(true);
        }
      }
    } catch {
      // Corrupted backup -- ignore
      localStorage.removeItem(storageKey);
    }

    initialLoadDoneRef.current = true;
  }, [storageKey]);

  // On content change: save to localStorage (throttled to 1s)
  useEffect(() => {
    if (!storageKey || !initialLoadDoneRef.current) return;

    const now = Date.now();
    const elapsed = now - lastWriteRef.current;

    const writeBackup = () => {
      try {
        const backup: LocalBackup = {
          content,
          savedAt: Date.now(),
        };
        localStorage.setItem(storageKey, JSON.stringify(backup));
        lastWriteRef.current = Date.now();
        setHasBackup(true);
      } catch {
        // localStorage full or unavailable -- silently skip
      }
    };

    if (elapsed >= 1000) {
      writeBackup();
    } else {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
      throttleTimerRef.current = setTimeout(writeBackup, 1000 - elapsed);
    }

    return () => {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
    };
  }, [storageKey, content]);

  const clearBackup = () => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
    }
    setRecoveredContent(null);
    setHasBackup(false);
  };

  return { recoveredContent, clearBackup, hasBackup };
}
