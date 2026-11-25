"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";

import { nodeKindMeta, type WorkflowNode } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export function WorkflowNodeCard({ data, selected }: NodeProps<WorkflowNode>) {
  const meta = nodeKindMeta(data.kind);
  const summary = Object.values(data.config).find(Boolean);
  const problems = (data as { problems?: { severity: string; message: string }[] }).problems ?? [];
  // Run overlay (walk-through or a real run): paint status on the same canvas.
  const runState = (data as { runState?: "active" | "done" | "failed" }).runState;
  const hasError = problems.some((p) => p.severity === "error");
  const hasWarning = !hasError && problems.length > 0;
  return (
    <div
      className={cn(
        "bg-card text-card-foreground relative min-w-[168px] max-w-[214px] rounded-[10px] border border-border px-3 py-2.5 shadow-sm",
        "border-t-[3px]",
        selected && "outline-brand outline outline-2 outline-offset-1",
        hasError && !selected && "outline outline-2 outline-offset-1 outline-red-500",
        hasWarning && !selected && "outline outline-2 outline-offset-1 outline-amber-500",
        runState === "active" && "outline outline-[3px] outline-offset-2 outline-brand motion-safe:animate-pulse",
        runState === "done" && "bg-emerald-500/10 ring-1 ring-emerald-500/50",
        runState === "failed" && "bg-red-500/10 ring-2 ring-red-500",
      )}
      data-run-state={runState}
      title={problems.map((p) => p.message).join("\n") || undefined}
      style={{ borderTopColor: meta.color }}
    >
      {data.kind !== "trigger" ? (
        <Handle
          type="target"
          position={Position.Left}
          className="!border-background !bg-muted-foreground/70 hover:!bg-brand !size-3.5 !border-2 transition-colors"
        />
      ) : null}
      {problems.length > 0 ? (
        <span
          aria-label={`${problems.length} problem${problems.length > 1 ? "s" : ""} with this step`}
          className={cn(
            "absolute -top-2.5 -right-2.5 grid size-5 place-items-center rounded-full text-[11px] font-bold text-white shadow",
            hasError ? "bg-red-500" : "bg-amber-500",
          )}
        >
          !
        </span>
      ) : null}
      <div className="flex items-center gap-1.5">
        <span
          className="grid size-5 place-items-center rounded-md border text-[12.5px] leading-none"
          style={{
            color: meta.color,
            borderColor: `${meta.color}44`,
            background: `${meta.color}18`,
          }}
        >
          {meta.glyph}
        </span>
        <span
          className="font-mono text-[11.5px] tracking-wide uppercase"
          style={{ color: meta.color }}
        >
          {meta.label}
        </span>
      </div>
      <b className="mt-2 block text-sm font-semibold">{data.label}</b>
      {runState ? (
        <span className="text-muted-foreground mt-1 block text-[11px] font-medium">
          {runState === "active" ? "Running now" : runState === "done" ? "Done" : "Failed"}
        </span>
      ) : null}
      {summary ? (
        <small className="text-muted-foreground mt-1.5 block text-xs leading-snug">{summary}</small>
      ) : null}
      {data.kind !== "end" ? (
        <Handle
          type="source"
          position={Position.Right}
          className="!border-background !bg-muted-foreground/70 hover:!bg-brand !size-3.5 !border-2 transition-colors"
        />
      ) : null}
    </div>
  );
}
