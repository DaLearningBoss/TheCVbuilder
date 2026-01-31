"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { updateCV } from "@/lib/api";
import type { CVContent } from "@/lib/cv-types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Debounced autosave hook that persists CV content to the backend.
 *
 * - Compares serialized content on every change
 * - Fires save after 500ms of inactivity (debounce)
 * - Shows save status: idle -> saving -> saved -> idle
 * - On unmount, fires one final save if there are pending changes
 */
export function useAutosave(
  cvId: string | null,
  content: CVContent,
  sectionOrder: string[],
  options?: { onSaveSuccess?: () => void }
): { saveStatus: SaveStatus } {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevContentRef = useRef<string>("");
  const pendingRef = useRef(false);
  const onSaveSuccessRef = useRef(options?.onSaveSuccess);
  const contentRef = useRef(content);
  const sectionOrderRef = useRef(sectionOrder);
  const cvIdRef = useRef(cvId);

  // Keep refs up to date
  onSaveSuccessRef.current = options?.onSaveSuccess;
  contentRef.current = content;
  sectionOrderRef.current = sectionOrder;
  cvIdRef.current = cvId;

  const doSave = useCallback(async () => {
    const id = cvIdRef.current;
    if (!id) return;

    setSaveStatus("saving");
    pendingRef.current = false;

    try {
      await updateCV(id, {
        content: contentRef.current as unknown as Record<string, unknown>,
        section_order: sectionOrderRef.current,
      });
      setSaveStatus("saved");
      onSaveSuccessRef.current?.();

      // Reset to idle after 2 seconds
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        setSaveStatus("idle");
      }, 2000);
    } catch {
      setSaveStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!cvId) return;

    const serialized = JSON.stringify({ content, sectionOrder });

    // Skip initial mount (no previous content yet)
    if (prevContentRef.current === "") {
      prevContentRef.current = serialized;
      return;
    }

    // No change
    if (serialized === prevContentRef.current) return;

    prevContentRef.current = serialized;
    pendingRef.current = true;

    // Clear existing debounce timer
    if (timerRef.current) clearTimeout(timerRef.current);

    // Set new 500ms debounce
    timerRef.current = setTimeout(() => {
      doSave();
    }, 500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [cvId, content, sectionOrder, doSave]);

  // On unmount: fire final save if pending
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

      if (pendingRef.current && cvIdRef.current) {
        // Fire-and-forget final save
        const id = cvIdRef.current;
        const c = contentRef.current;
        const so = sectionOrderRef.current;
        updateCV(id, {
          content: c as unknown as Record<string, unknown>,
          section_order: so,
        }).catch(() => {
          // Best-effort on unmount; localStorage backup covers this
        });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { saveStatus };
}
