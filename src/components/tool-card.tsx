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
  pending: "border-amber-300 bg-amber-500/10 text-amber-800",
  succeeded: "border-emerald-300 bg-emerald-500/10 text-emerald-800",
  failed: "border-red-300 bg-red-500/10 text-red-800",
};

export function ToolCard({ item }: { item: ToolCardItem }) {
  const status = item.status || "pending";
  const Icon =
    status === "succeeded" ? CircleCheck : status === "failed" ? CircleAlert : LoaderCircle;
  return (
    <article className={cn("rounded-xl border p-3", tone[status] ?? tone.pending)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{item.tool_name}</p>
        <span className="inline-flex items-center gap-1 text-xs capitalize">
          <Icon size={13} className={status === "pending" ? "animate-spin" : undefined} />
          {status}
        </span>
      </div>
      {item.error_code ? <p className="mt-1 text-xs">{item.error_code}</p> : null}
    </article>
  );
}
