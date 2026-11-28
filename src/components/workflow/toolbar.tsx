"use client";

import { ArrowLeft, Check, GitBranchPlus, LayoutGrid, Map as MapIcon, PanelLeft, PanelRight, Redo2, Save, Undo2, Workflow as WorkflowIcon } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { WorkflowDefinitionRecord } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export type SaveState = "loading" | "saved" | "dirty" | "saving" | "error" | "readonly";
export type ViewMode = "draft" | "live" | "run";

const SAVE_COPY: Record<SaveState, string> = {
  loading: "",
  saved: "All changes saved",
  dirty: "Unsaved changes",
  saving: "Saving…",
  error: "Couldn’t save. Retrying when you next edit",
  readonly: "Read-only",
};

export function WorkflowToolbar({
  definitionId,
  definition,
  loaded,
  mode,
  hasDraft,
  saveState,
  canUndo,
  canRedo,
  showLibrary,
  showSettings,
  showMinimap,
  errorCount,
  nodeCount,
  onMode,
  onCreateDraft,
  onUndo,
  onRedo,
  onToggleLibrary,
  onToggleSettings,
  onToggleMinimap,
  onTidy,
  onSave,
  onValidate,
  onPublish,
}: {
  definitionId: string;
  definition: WorkflowDefinitionRecord | null;
  loaded: boolean;
  mode: ViewMode;
  hasDraft: boolean;
  saveState: SaveState;
  canUndo: boolean;
  canRedo: boolean;
  showLibrary: boolean;
  showSettings: boolean;
  showMinimap: boolean;
  errorCount: number;
  nodeCount: number;
  onMode: (mode: "draft" | "live") => void;
  onCreateDraft: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleLibrary: () => void;
  onToggleSettings: () => void;
  onToggleMinimap: () => void;
  onTidy: () => void;
  onSave: () => void;
  onValidate: () => void;
  onPublish: () => void;
}) {
  const live = definition?.published_version ?? null;
  const editing = mode === "draft" && hasDraft;
  return (
    <div>
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
        <Link href="/app/designer/workflows">
          <ArrowLeft size={14} /> Workflows
        </Link>
      </Button>
      <PageHeader
        className="mb-0"
        title={definition?.name ?? (loaded ? "Workflow" : "Loading workflow")}
        description={definition ? `${definition.channel_scope} · ${definition.trigger || "No trigger published yet"}` : "Loading the saved draft"}
        actions={
          <div className="flex flex-wrap gap-2">
            {editing ? (
              <div className="flex gap-1" role="group" aria-label="History">
                <Button data-cy="undo" variant="outline" size="icon-sm" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl/⌘ Z)" aria-label="Undo">
                  <Undo2 size={14} />
                </Button>
                <Button data-cy="redo" variant="outline" size="icon-sm" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo">
                  <Redo2 size={14} />
                </Button>
              </div>
            ) : null}
            <div className="flex gap-1" role="group" aria-label="Panels">
              <Button data-cy="toggle-library" variant={showLibrary ? "secondary" : "outline"} size="icon-sm" onClick={onToggleLibrary} aria-pressed={showLibrary} title="Show or hide the step library" aria-label="Toggle step library">
                <PanelLeft size={14} />
              </Button>
              <Button data-cy="toggle-settings" variant={showSettings ? "secondary" : "outline"} size="icon-sm" onClick={onToggleSettings} aria-pressed={showSettings} title="Show or hide the step settings" aria-label="Toggle step settings">
                <PanelRight size={14} />
              </Button>
              <Button data-cy="toggle-minimap" variant={showMinimap ? "secondary" : "outline"} size="icon-sm" onClick={onToggleMinimap} aria-pressed={showMinimap} title="Show or hide the minimap (⌘0 fits, ⌘+ / ⌘− zoom)" aria-label="Toggle minimap">
                <MapIcon size={14} />
              </Button>
            </div>
            {editing ? (
              <>
                <Button data-cy="tidy-up" variant="outline" size="sm" onClick={onTidy} disabled={nodeCount < 2} title="Arrange steps left to right">
                  <LayoutGrid size={13} /> Tidy up
                </Button>
                <Button data-cy="workflow-save-draft" variant="outline" size="sm" onClick={onSave} title="Drafts save automatically; this saves now">
                  <Save size={13} /> Save now
                </Button>
              </>
            ) : null}
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/app/designer/workflows/${definitionId}/runs`}>Run history</Link>
            </Button>
            {editing ? (
              <>
                <Button data-cy="workflow-validate" variant="outline" size="sm" onClick={onValidate}>
                  <Check size={13} /> Validate
                </Button>
                <Button data-cy="workflow-publish" size="sm" disabled={errorCount > 0} onClick={onPublish} title={errorCount > 0 ? "Resolve validation errors first" : undefined}>
                  Publish
                </Button>
              </>
            ) : live && !hasDraft && mode !== "run" ? (
              <Button data-cy="create-draft" size="sm" onClick={onCreateDraft}>
                <GitBranchPlus size={13} /> Create draft from v{live}
              </Button>
            ) : null}
          </div>
        }
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <WorkflowIcon size={15} className="text-muted-foreground" />
        {live && hasDraft && mode !== "run" ? (
          <div role="tablist" aria-label="Version" className="bg-muted inline-flex rounded-md p-0.5 text-2xs font-semibold tracking-wide" data-cy="version-switcher">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "draft"}
              data-cy="version-switch-draft"
              onClick={() => onMode("draft")}
              className={cn("rounded px-2 py-0.5", mode === "draft" ? "bg-card shadow-sm" : "text-muted-foreground")}
            >
              DRAFT{definition?.draft_from_version ? ` (from v${definition.draft_from_version})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "live"}
              data-cy="version-switch-live"
              onClick={() => onMode("live")}
              className={cn("rounded px-2 py-0.5", mode === "live" ? "bg-card shadow-sm" : "text-muted-foreground")}
            >
              PUBLISHED v{live}
            </button>
          </div>
        ) : (
          <Badge variant="secondary" className="rounded-md text-2xs tracking-wide" data-cy="version-badge">
            {mode === "run" ? "RUN VIEW" : live && !hasDraft ? `PUBLISHED v${live}` : "DRAFT"}
          </Badge>
        )}
        <span
          data-cy="save-state"
          role="status"
          className={cn("text-xs", saveState === "dirty" || saveState === "error" ? "font-medium text-degraded" : "text-muted-foreground")}
        >
          {editing ? SAVE_COPY[saveState] : loaded ? SAVE_COPY.readonly : ""}
        </span>
      </div>
    </div>
  );
}
