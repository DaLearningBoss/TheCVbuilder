"use client";

import { useState, useRef, useEffect } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Eye,
  EyeOff,
  Pencil,
  Check,
  ChevronDown,
  ChevronRight,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type SectionKey,
  type SectionMetaMap,
  getSectionLabel,
  SECTION_LABELS,
} from "@/lib/cv-types";

// ---------- Props ----------

interface SectionManagerProps {
  sectionOrder: SectionKey[];
  sectionMeta: SectionMetaMap;
  currentStep: number;
  completedSteps: Set<number>;
  onReorder: (newOrder: SectionKey[]) => void;
  onToggleVisibility: (key: SectionKey) => void;
  onRename: (key: SectionKey, newLabel: string) => void;
  onStepClick: (index: number) => void;
}

// ---------- Sortable Section Row ----------

interface SortableRowProps {
  sectionKey: SectionKey;
  index: number;
  isActive: boolean;
  isCompleted: boolean;
  isHidden: boolean;
  label: string;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onConfirmEdit: (newLabel: string) => void;
  onToggleVisibility: () => void;
  onNavigate: () => void;
}

function SortableRow({
  sectionKey,
  index,
  isActive,
  isCompleted,
  isHidden,
  label,
  isEditing,
  onEdit,
  onCancelEdit,
  onConfirmEdit,
  onToggleVisibility,
  onNavigate,
}: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sectionKey });

  const inputRef = useRef<HTMLInputElement>(null);
  const [editValue, setEditValue] = useState(label);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    setEditValue(label);
  }, [label]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      onConfirmEdit(editValue.trim());
    } else if (e.key === "Escape") {
      setEditValue(label);
      onCancelEdit();
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors group",
        isDragging && "z-50 bg-card shadow-lg border",
        isHidden && "opacity-50"
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Step indicator */}
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
          isActive
            ? "bg-primary text-primary-foreground"
            : isCompleted
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground"
        )}
      >
        {isCompleted ? <Check className="h-3.5 w-3.5" /> : index + 1}
      </span>

      {/* Label / edit input */}
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => onConfirmEdit(editValue.trim())}
            className="w-full rounded border bg-background px-2 py-0.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
        ) : (
          <button
            type="button"
            onClick={onNavigate}
            className={cn(
              "text-left truncate w-full font-medium transition-colors",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={onEdit}
          className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          title="Rename section"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleVisibility}
          className="rounded p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          title={isHidden ? "Show section" : "Hide section"}
        >
          {isHidden ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

// ---------- Section Manager ----------

export function SectionManager({
  sectionOrder,
  sectionMeta,
  currentStep,
  completedSteps,
  onReorder,
  onToggleVisibility,
  onRename,
  onStepClick,
}: SectionManagerProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingKey, setEditingKey] = useState<SectionKey | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Compute visible sections for navigation
  const visibleSections = sectionOrder.filter(
    (key) => !sectionMeta[key]?.hidden
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sectionOrder.indexOf(active.id as SectionKey);
    const newIndex = sectionOrder.indexOf(over.id as SectionKey);
    onReorder(arrayMove(sectionOrder, oldIndex, newIndex));
  };

  const handleConfirmEdit = (key: SectionKey, newLabel: string) => {
    // If empty or same as default label, clear custom label
    if (!newLabel || newLabel === SECTION_LABELS[key]) {
      onRename(key, "");
    } else {
      onRename(key, newLabel);
    }
    setEditingKey(null);
  };

  // Collapsed view: simple step list (visible sections only)
  if (!isExpanded) {
    return (
      <div className="flex flex-col h-full">
        {/* Toggle header */}
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="flex items-center gap-2 px-3 py-2 mb-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <Settings2 className="h-4 w-4" />
          <span>Manage Sections</span>
          <ChevronRight className="h-4 w-4 ml-auto" />
        </button>

        {/* Simple step navigation (visible sections only) */}
        <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 flex-1">
          {visibleSections.map((key, index) => {
            const isActive = index === currentStep;
            const globalIndex = sectionOrder.indexOf(key);
            const isCompleted = completedSteps.has(globalIndex);

            return (
              <button
                key={key}
                type="button"
                onClick={() => onStepClick(index)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors text-left whitespace-nowrap md:whitespace-normal",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    isActive
                      ? "bg-primary-foreground text-primary"
                      : isCompleted
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span>{getSectionLabel(key, sectionMeta)}</span>
              </button>
            );
          })}
        </nav>

        {/* Navigation buttons */}
        <div className="flex gap-2 pt-4 border-t mt-4">
          <button
            type="button"
            onClick={() => onStepClick(currentStep - 1)}
            disabled={currentStep === 0}
            className={cn(
              "flex-1 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
              currentStep === 0
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-accent"
            )}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => onStepClick(currentStep + 1)}
            disabled={currentStep === visibleSections.length - 1}
            className={cn(
              "flex-1 rounded-md bg-primary text-primary-foreground px-3 py-1.5 text-sm font-medium transition-colors",
              currentStep === visibleSections.length - 1
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-primary/90"
            )}
          >
            Next
          </button>
        </div>
      </div>
    );
  }

  // Expanded view: full section manager with DnD
  return (
    <div className="flex flex-col h-full">
      {/* Toggle header */}
      <button
        type="button"
        onClick={() => setIsExpanded(false)}
        className="flex items-center gap-2 px-3 py-2 mb-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      >
        <Settings2 className="h-4 w-4" />
        <span>Manage Sections</span>
        <ChevronDown className="h-4 w-4 ml-auto" />
      </button>

      {/* DnD sortable list */}
      <div className="flex-1 overflow-y-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sectionOrder}
            strategy={verticalListSortingStrategy}
          >
            {sectionOrder.map((key, index) => {
              const isHidden = !!sectionMeta[key]?.hidden;
              const visibleIndex = visibleSections.indexOf(key);
              const isActive = !isHidden && visibleIndex === currentStep;
              const isCompleted = completedSteps.has(index);
              const label = getSectionLabel(key, sectionMeta);

              return (
                <SortableRow
                  key={key}
                  sectionKey={key}
                  index={index}
                  isActive={isActive}
                  isCompleted={isCompleted}
                  isHidden={isHidden}
                  label={label}
                  isEditing={editingKey === key}
                  onEdit={() => setEditingKey(key)}
                  onCancelEdit={() => setEditingKey(null)}
                  onConfirmEdit={(newLabel) =>
                    handleConfirmEdit(key, newLabel)
                  }
                  onToggleVisibility={() => onToggleVisibility(key)}
                  onNavigate={() => {
                    if (!isHidden) {
                      onStepClick(visibleIndex);
                    }
                  }}
                />
              );
            })}
          </SortableContext>
        </DndContext>
      </div>

      {/* Navigation buttons */}
      <div className="flex gap-2 pt-4 border-t mt-4">
        <button
          type="button"
          onClick={() => onStepClick(currentStep - 1)}
          disabled={currentStep === 0}
          className={cn(
            "flex-1 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
            currentStep === 0
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-accent"
          )}
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onStepClick(currentStep + 1)}
          disabled={currentStep === visibleSections.length - 1}
          className={cn(
            "flex-1 rounded-md bg-primary text-primary-foreground px-3 py-1.5 text-sm font-medium transition-colors",
            currentStep === visibleSections.length - 1
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-primary/90"
          )}
        >
          Next
        </button>
      </div>
    </div>
  );
}
