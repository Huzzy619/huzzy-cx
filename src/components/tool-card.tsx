"use client";

import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export type ToolCardItem = {
  id: string;
  tool_name: string;
  status: string;
  error_code?: string;
  result?: unknown;
};

const tone: Record<string, string> = {
  pending: "border-degraded/40 bg-degraded-bg text-degraded",
  succeeded: "border-verified/40 bg-verified-bg text-verified",
  failed: "border-critical/40 bg-critical-bg text-critical",
};

const STATUS_LABEL: Record<string, string> = { pending: "Running", succeeded: "Done", failed: "Failed" };

/** "getTransaction" -> "Get transaction". */
export function toolLabel(name: string) {
  const spaced = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function ToolCard({ item }: { item: ToolCardItem }) {
  const status = item.status || "pending";
  const Icon =
    status === "succeeded" ? CircleCheck : status === "failed" ? CircleAlert : LoaderCircle;
  return (
    <article className={cn("rounded-xl border p-3", tone[status] ?? tone.pending)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium" title={item.tool_name}>{toolLabel(item.tool_name)}</p>
        <span className="inline-flex items-center gap-1 text-xs">
          <Icon size={13} className={status === "pending" ? "animate-spin" : undefined} />
          {STATUS_LABEL[status] ?? status}
        </span>
      </div>
      {item.error_code ? <p className="mt-1 text-xs">Reason: {item.error_code.replace(/_/g, " ")}</p> : null}
    </article>
  );
}
