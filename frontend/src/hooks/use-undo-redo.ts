"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import type { CVContent, SectionKey, SectionMetaMap } from "@/lib/cv-types";
import type { TemplateCustomization } from "@/lib/templates";

// ---------- Types ----------

export interface UndoRedoState {
  content: CVContent;
  sectionOrder: SectionKey[];
  sectionMeta: SectionMetaMap;
  templateId: string;
  templateCustomization: TemplateCustomization;
}

export interface UseUndoRedoOptions {
  maxHistory?: number;
  onUndo?: (state: UndoRedoState) => void;
  onRedo?: (state: UndoRedoState) => void;
}

export interface UseUndoRedoReturn {
  pushState: (state: UndoRedoState) => void;
  syncCurrent: (state: UndoRedoState) => void;
  undo: () => UndoRedoState | null;
  redo: () => UndoRedoState | null;
  canUndo: boolean;
  canRedo: boolean;
}

// ---------- Deep clone helper ----------

function cloneState(state: UndoRedoState): UndoRedoState {
  return structuredClone(state);
}

// ---------- Hook ----------

export function useUndoRedo(
  options?: UseUndoRedoOptions
): UseUndoRedoReturn {
  const maxHistory = options?.maxHistory ?? 50;

  // History stacks stored as refs to avoid re-renders on every push
  const pastRef = useRef<UndoRedoState[]>([]);
  const futureRef = useRef<UndoRedoState[]>([]);
  const currentRef = useRef<UndoRedoState | null>(null);

  // Callback refs (always up to date, no stale closures)
  const onUndoRef = useRef(options?.onUndo);
  const onRedoRef = useRef(options?.onRedo);
  onUndoRef.current = options?.onUndo;
  onRedoRef.current = options?.onRedo;

  // Boolean state drives UI rendering (button disabled states)
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const updateFlags = useCallback(() => {
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(futureRef.current.length > 0);
  }, []);

  const pushState = useCallback(
    (state: UndoRedoState) => {
      // If we have a current state, push it onto the undo stack
      if (currentRef.current !== null) {
        pastRef.current.push(cloneState(currentRef.current));
        // Trim oldest entries if over limit
        if (pastRef.current.length > maxHistory) {
          pastRef.current.shift();
        }
      }

      // Record the new state as current
      currentRef.current = cloneState(state);

      // New edit invalidates redo history
      futureRef.current = [];

      updateFlags();
    },
    [maxHistory, updateFlags]
  );

  // Update currentRef to match actual React state (without pushing to history)
  const syncCurrent = useCallback((state: UndoRedoState) => {
    currentRef.current = cloneState(state);
  }, []);

  const undo = useCallback((): UndoRedoState | null => {
    if (pastRef.current.length === 0) return null;

    // Pop from past
    const previous = pastRef.current.pop()!;

    // Push current onto future (redo stack)
    if (currentRef.current !== null) {
      futureRef.current.push(cloneState(currentRef.current));
    }

    // Set the popped state as current
    currentRef.current = cloneState(previous);

    updateFlags();

    // Notify via callback
    onUndoRef.current?.(previous);

    return previous;
  }, [updateFlags]);

  const redo = useCallback((): UndoRedoState | null => {
    if (futureRef.current.length === 0) return null;

    // Pop from future
    const next = futureRef.current.pop()!;

    // Push current onto past (undo stack)
    if (currentRef.current !== null) {
      pastRef.current.push(cloneState(currentRef.current));
    }

    // Set the popped state as current
    currentRef.current = cloneState(next);

    updateFlags();

    // Notify via callback
    onRedoRef.current?.(next);

    return next;
  }, [updateFlags]);

  // Keyboard shortcut listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;

      // Redo: Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y
      if (
        (e.key === "z" || e.key === "Z") &&
        e.shiftKey &&
        isMod
      ) {
        e.preventDefault();
        redo();
        return;
      }

      if (e.key === "y" && isMod) {
        e.preventDefault();
        redo();
        return;
      }

      // Undo: Ctrl/Cmd+Z (without Shift)
      if (e.key === "z" && isMod && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  return { pushState, syncCurrent, undo, redo, canUndo, canRedo };
}
