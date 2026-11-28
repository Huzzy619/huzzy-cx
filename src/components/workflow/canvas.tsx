"use client";

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type Edge, type EdgeProps } from "@xyflow/react";
import { useState } from "react";

import { EdgeLabelPicker } from "@/components/workflow/inspector";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { NodeKind } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export type LabelledEdgeData = {
  sourceKind: NodeKind | null;
  readOnly: boolean;
  /** Unlabelled branch: a validation error (DAG-22/51). */
  missing: boolean;
  diff?: "added" | "removed" | null;
  onLabel: (edgeId: string, label: string) => void;
};

export type LabelledEdge = Edge<LabelledEdgeData, "labelled">;

/** A line whose label is edited where it sits (DAG-22): click the chip, pick a valid label. */
export function LabelledEdgeView({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, label, data, markerEnd, style, selected, animated }: EdgeProps<LabelledEdge>) {
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const [open, setOpen] = useState(false);
  const text = String(label ?? "");
  const missing = Boolean(data?.missing);
  const readOnly = Boolean(data?.readOnly);
  const showChip = Boolean(text) || missing || (!readOnly && selected);

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        className={cn(animated && "react-flow__edge-path-animated")}
        style={{
          ...style,
          stroke: missing ? "var(--color-critical)" : data?.diff === "added" ? "var(--color-verified)" : undefined,
          strokeWidth: missing || selected ? 2 : undefined,
        }}
      />
      {showChip ? (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`, pointerEvents: "all" }}
          >
            <Popover open={open && !readOnly} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-cy="edge-label"
                  data-edge-id={id}
                  data-missing={missing || undefined}
                  disabled={readOnly}
                  aria-label={text ? `Path label ${text}. Click to change.` : "This path has no label. Click to name it."}
                  className={cn(
                    "bg-card rounded-md border px-1.5 py-0.5 font-mono text-2xs shadow-sm",
                    missing ? "border-critical text-critical" : "text-muted-foreground",
                    !readOnly && "hover:border-brand cursor-pointer",
                  )}
                >
                  {text || (missing ? "needs a label" : "+ label")}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-2" data-cy="edge-label-editor">
                <p className="text-muted-foreground mb-1.5 text-2xs">Take this path when…</p>
                <EdgeLabelPicker
                  label={text}
                  sourceKind={data?.sourceKind ?? null}
                  autoFocus
                  onChange={(next) => {
                    data?.onLabel(id, next);
                    if (next) setOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
}

export const edgeTypes = { labelled: LabelledEdgeView };
