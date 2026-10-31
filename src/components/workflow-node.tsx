"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";

import { nodeKindMeta, type WorkflowNode } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export function WorkflowNodeCard({ data, selected }: NodeProps<WorkflowNode>) {
  const meta = nodeKindMeta(data.kind);
  const summary = Object.values(data.config).find(Boolean);
  return (
    <div
      className={cn(
        "bg-card text-card-foreground min-w-[168px] max-w-[214px] rounded-[10px] border border-border px-3 py-2.5 shadow-sm",
        "border-t-[3px]",
        selected && "outline-brand outline outline-2 outline-offset-1",
      )}
      style={{ borderTopColor: meta.color }}
    >
      {data.kind !== "trigger" ? (
        <Handle
          type="target"
          position={Position.Left}
          className="!border-background !bg-muted-foreground/60 !size-2.5 !border-2"
        />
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
      {summary ? (
        <small className="text-muted-foreground mt-1.5 block text-xs leading-snug">{summary}</small>
      ) : null}
      {data.kind !== "end" ? (
        <Handle
          type="source"
          position={Position.Right}
          className="!border-background !bg-muted-foreground/60 !size-2.5 !border-2"
        />
      ) : null}
    </div>
  );
}
