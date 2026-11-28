"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { enableSampleData, removeSampleData } from "@/lib/activation";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/** CMP-26: every sample tile, chart and row carries this badge. */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <Badge variant="outline" data-cy="sample-badge" className={cn("border-info/40 bg-info-bg text-info", className)}>
      <FlaskConical aria-hidden /> Sample
    </Badge>
  );
}

/** The page banner while sample data is showing, with one-click removal (ACT-31). */
export function SampleBanner({ onRemoved, autoOff = false }: { onRemoved: () => void; autoOff?: boolean }) {
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      const result = await removeSampleData();
      toast.success(`Removed ${result.count} sample conversation${result.count === 1 ? "" : "s"}.`);
      onRemoved();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Could not remove the sample data.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      role="status"
      data-cy="sample-banner"
      className="border-info/40 bg-info-bg text-info flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <FlaskConical size={18} className="mt-0.5 shrink-0" aria-hidden />
        <div className="text-sm">
          <p className="font-semibold">
            {autoOff ? "Your first real conversation arrived" : "Sample data is on"}
          </p>
          <p className="opacity-90">
            {autoOff
              ? "Sample mode switched off. Remove the sample conversations so only real ones remain."
              : "These conversations are simulated so you can see what good looks like. They are not counted in real metrics, billing or exports."}
          </p>
        </div>
      </div>
      <Button data-cy="sample-remove" size="sm" variant="outline" className="bg-background shrink-0" disabled={busy} onClick={() => void remove()}>
        {busy ? "Removing…" : "Remove sample data"}
      </Button>
    </div>
  );
}

/** Empty-state offer: switch on sample data in a workspace with no real conversations (ACT-30). */
export function SampleOffer({ onEnabled, className }: { onEnabled: () => void; className?: string }) {
  const [busy, setBusy] = useState(false);
  async function enable() {
    setBusy(true);
    try {
      const result = await enableSampleData();
      toast.success(`Added ${result.count} sample conversations.`);
      onEnabled();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Could not add sample data.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={cn("flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <p className="text-muted-foreground text-sm">
        No real conversations yet. Load clearly labelled sample conversations, with replays, escalation reasons and a quality review, to see what this looks like.
      </p>
      <Button data-cy="sample-enable" size="sm" variant="outline" className="shrink-0" disabled={busy} onClick={() => void enable()}>
        <FlaskConical size={14} /> {busy ? "Adding…" : "Show sample data"}
      </Button>
    </div>
  );
}
