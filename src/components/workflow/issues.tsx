"use client";

import { Check, CircleAlert, CircleX, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { issueNodeIds, type ValidationIssue, type WorkflowNode } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

/** Blocking problems above the canvas; "Show step" selects and centres it (DAG-52). */
export function ErrorBanner({ errors, nodes, onFocus }: { errors: ValidationIssue[]; nodes: WorkflowNode[]; onFocus: (id: string) => void }) {
  if (!errors.length) return null;
  return (
    <div role="alert" className="rounded-xl border border-critical/60 bg-critical-bg px-4 py-3 text-sm text-critical">
      <div className="flex items-start gap-2">
        <CircleX size={14} className="mt-0.5 shrink-0" />
        <b>
          {errors.length} thing{errors.length > 1 ? "s" : ""} to fix before you can publish
        </b>
      </div>
      <ul className="mt-2 space-y-1 pl-6">
        {errors.slice(0, 4).map((issue, index) => {
          const target = issueNodeIds(issue, nodes)[0];
          return (
            <li key={index} className="flex flex-wrap items-baseline gap-x-2">
              <span>{issue.message}</span>
              {target ? (
                <button type="button" className="font-medium underline underline-offset-2" onClick={() => onFocus(target)}>
                  Show step
                </button>
              ) : null}
            </li>
          );
        })}
        {errors.length > 4 ? <li className="opacity-80">…and {errors.length - 4} more in the checks panel below.</li> : null}
      </ul>
    </div>
  );
}

/** Issues tray: every error, warning and note; click one to jump to its step. */
export function ChecksTray({
  ran,
  issues,
  nodes,
  onRerun,
  onFocus,
}: {
  ran: boolean;
  issues: ValidationIssue[];
  nodes: WorkflowNode[];
  onRerun: () => void;
  onFocus: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">CHECKS</CardTitle>
        <Button variant="ghost" size="xs" onClick={onRerun}>
          <RotateCcw size={12} /> Re-run
        </Button>
      </CardHeader>
      <CardContent>
        {!ran ? (
          <p className="text-muted-foreground text-sm">Press Validate to check that every step is connected and configured.</p>
        ) : (
          <ul className="space-y-2">
            {issues.map((issue, index) => {
              const target = issueNodeIds(issue, nodes)[0];
              return (
                <li key={index}>
                  <button
                    type="button"
                    disabled={!target}
                    onClick={() => target && onFocus(target)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs enabled:hover:underline",
                      issue.severity === "error" && "border-critical/60 bg-critical-bg text-critical",
                      issue.severity === "warning" && "border-degraded/60 bg-degraded-bg text-degraded",
                      issue.severity === "info" && "bg-muted/40 text-muted-foreground",
                    )}
                  >
                    {issue.severity === "error" ? (
                      <CircleX size={13} className="mt-0.5 shrink-0" />
                    ) : issue.severity === "warning" ? (
                      <CircleAlert size={13} className="mt-0.5 shrink-0" />
                    ) : (
                      <Check size={13} className="mt-0.5 shrink-0" />
                    )}
                    {issue.message}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
