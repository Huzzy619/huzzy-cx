"use client";

import { GitCompare, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WorkflowDiff } from "@/lib/workflow-diff";
import type { ValidationIssue } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

function diffSummary(diff: WorkflowDiff | null, liveVersion: number | null): string {
  if (!liveVersion) return "First version: every step is new.";
  if (!diff) return "Comparing with the live version…";
  if (diff.empty) return `No changes from live v${liveVersion}.`;
  const counts = { added: 0, removed: 0, changed: 0 };
  diff.nodes.forEach((change) => (counts[change] += 1));
  const parts = [
    counts.added && `${counts.added} added`,
    counts.changed && `${counts.changed} changed`,
    counts.removed && `${counts.removed} removed`,
    diff.edgesAdded + diff.edgesRemoved + diff.edgesRelabelled && `${diff.edgesAdded + diff.edgesRemoved + diff.edgesRelabelled} path change(s)`,
  ].filter(Boolean);
  return `${parts.join(" · ")} since live v${liveVersion}.`;
}

export function PublishDialog({
  open,
  name,
  nextVersion,
  liveVersion,
  scope,
  warnings,
  diff,
  onReviewChanges,
  onConfirm,
  onClose,
}: {
  open: boolean;
  name: string;
  nextVersion: number;
  liveVersion: number | null;
  scope: string;
  warnings: ValidationIssue[];
  diff: WorkflowDiff | null;
  onReviewChanges: () => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent data-cy="publish-dialog">
        <DialogHeader>
          <DialogTitle>Publish “{name}” as v{nextVersion}?</DialogTitle>
          <DialogDescription>This puts the workflow in front of customers.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">New version</dt>
            <dd className="font-medium">v{nextVersion}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Applies to</dt>
            <dd className="font-medium">{scope === "any" ? "Any channel" : scope}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Blocking issues</dt>
            <dd className="font-medium text-verified">None</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Changes</dt>
            <dd className="flex items-center gap-2 text-right font-medium" data-cy="publish-diff-summary">
              {diffSummary(diff, liveVersion)}
            </dd>
          </div>
        </dl>
        {liveVersion ? (
          <Button data-cy="review-changes" variant="outline" size="sm" className="w-fit" onClick={onReviewChanges} disabled={!diff}>
            <GitCompare size={13} /> Review changes on the canvas
          </Button>
        ) : null}
        {warnings.length ? (
          <div className="space-y-1 rounded-lg border border-degraded/40 bg-degraded-bg p-3 text-sm text-degraded">
            <p className="font-medium">
              {warnings.length} warning{warnings.length > 1 ? "s" : ""} (you can still publish)
            </p>
            <ul className="list-disc space-y-0.5 pl-5 text-xs">
              {warnings.slice(0, 4).map((issue, index) => (
                <li key={index}>{issue.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="text-muted-foreground text-sm">
          v{nextVersion} replaces the live version for <b>new</b> conversations. Conversations already in progress keep the version they started with.
        </p>
        <DialogFooter>
          <Button autoFocus variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button data-cy="publish-confirm" onClick={onConfirm}>
            Publish v{nextVersion}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const CHANGE_TONE = {
  added: "border-verified/40 bg-verified-bg text-verified",
  changed: "border-degraded/40 bg-degraded-bg text-degraded",
  removed: "border-critical/40 bg-critical-bg text-critical",
} as const;

/** DAG-41: the list beside the highlighted canvas. */
export function DiffPanel({
  diff,
  liveVersion,
  onFocus,
  onBackToPublish,
  onClose,
}: {
  diff: WorkflowDiff;
  liveVersion: number;
  onFocus: (id: string) => void;
  onBackToPublish: () => void;
  onClose: () => void;
}) {
  const rows = [...diff.nodes.entries()];
  return (
    <div data-cy="diff-panel" className="space-y-2 rounded-xl border px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="inline-flex items-center gap-2">
          <GitCompare size={14} /> Changes since live v{liveVersion}
        </b>
        <div className="flex gap-2">
          <Button size="sm" onClick={onBackToPublish}>
            Back to publish
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Close the comparison" onClick={onClose}>
            <X size={14} />
          </Button>
        </div>
      </div>
      {diff.empty ? (
        <p className="text-muted-foreground">Nothing has changed.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map(([id, change]) => (
            <li key={id} data-cy={`diff-${change}`} className="flex flex-wrap items-baseline gap-2">
              <span className={cn("rounded border px-1.5 text-2xs font-semibold uppercase", CHANGE_TONE[change])}>{change}</span>
              <button type="button" className="font-medium hover:underline" disabled={change === "removed"} onClick={() => onFocus(id)}>
                {diff.labels.get(id) ?? id}
              </button>
              {diff.fields.get(id)?.length ? <span className="text-muted-foreground text-xs">{diff.fields.get(id)!.join(", ")}</span> : null}
            </li>
          ))}
          {diff.edgesAdded + diff.edgesRemoved + diff.edgesRelabelled ? (
            <li className="text-muted-foreground text-xs">
              Paths: {diff.edgesAdded} added · {diff.edgesRemoved} removed · {diff.edgesRelabelled} relabelled
            </li>
          ) : null}
        </ul>
      )}
    </div>
  );
}
