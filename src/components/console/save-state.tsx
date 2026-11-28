"use client";

import { AlertTriangle, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error" | "conflict";

/** CMP-12 / INT-43: Saved · Saving… · Unsaved changes · Couldn't save — Retry. */
export function SaveState({
  status,
  message,
  onRetry,
}: {
  status: SaveStatus;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <span data-cy="save-state" data-status={status} role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs">
      {status === "saving" ? (
        <>
          <Loader2 size={13} className="text-muted-foreground animate-spin" aria-hidden />
          <span className="text-muted-foreground">Saving…</span>
        </>
      ) : status === "saved" ? (
        <>
          <Check size={13} className="text-verified" aria-hidden />
          <span className="text-muted-foreground">Saved</span>
        </>
      ) : status === "unsaved" ? (
        <span className="text-muted-foreground">Unsaved changes</span>
      ) : (
        <>
          <AlertTriangle size={13} className="text-critical" aria-hidden />
          <span className="text-critical" title={message}>
            {status === "conflict" ? "Changed elsewhere" : "Couldn’t save"}
          </span>
          {onRetry ? (
            <Button type="button" size="sm" variant="link" className="h-auto p-0 text-xs" onClick={onRetry}>
              {status === "conflict" ? "Reload" : "Retry"}
            </Button>
          ) : null}
        </>
      )}
    </span>
  );
}
