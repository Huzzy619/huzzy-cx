"use client";

import { Bot, Flag, Headphones, PhoneIncoming, PhoneOff, Wrench } from "lucide-react";
import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { tenantApi } from "@/lib/api";
import { formatClock } from "@/lib/format";
import { subscribe } from "@/lib/realtime";
import { cn } from "@/lib/utils";

type Item = {
  kind: "started" | "answered" | "ai" | "tool" | "offered" | "accepted" | "declined" | "event" | "ended";
  at: string | null;
  at_ms: number | null;
  text: string;
  provenance: "ai" | "verified" | "failed" | "pending" | "system";
  payload: Record<string, unknown>;
};

const ICON = {
  started: PhoneIncoming,
  answered: PhoneIncoming,
  ai: Bot,
  tool: Wrench,
  offered: Headphones,
  accepted: Headphones,
  declined: Headphones,
  event: Flag,
  ended: PhoneOff,
} as const;

const TONE: Record<Item["provenance"], string> = {
  ai: "text-ai",
  verified: "text-verified",
  failed: "text-critical",
  pending: "text-degraded",
  system: "text-muted-foreground",
};

/**
 * Conversation replay (S29 · INS-30/32): lifecycle, AI steps, tools, people and events on one time axis;
 * selecting a step shows its (redacted) payload with its provenance.
 */
export function ReplayTimeline({ interactionId }: { interactionId: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      tenantApi<{ items: Item[] }>(`/interactions/${interactionId}/timeline`)
        .then((body) => !cancelled && (setItems(body.items), setError(false)))
        .catch(() => !cancelled && setError(true));
    void load();
    const off = subscribe("interaction.updated", (payload) => {
      if (payload.interaction_id === interactionId) void load();
    });
    return () => {
      cancelled = true;
      off();
    };
  }, [interactionId]);

  const chosen = selected !== null && items ? items[selected] : null;

  return (
    <section aria-label="Timeline" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div data-cy="replay-timeline" className="bg-card rounded-xl border">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">Timeline</h2>
        {error ? (
          <p role="alert" className="text-critical px-4 py-3 text-sm">Couldn’t load the timeline.</p>
        ) : !items ? (
          <Skeleton className="m-4 h-32" />
        ) : (
          <ol className="divide-y">
            {items.map((item, index) => {
              const Icon = ICON[item.kind] ?? Flag;
              return (
                <li key={`${item.kind}-${index}`}>
                  <button
                    type="button"
                    data-cy="timeline-item"
                    data-provenance={item.provenance}
                    aria-pressed={selected === index}
                    onClick={() => setSelected(index)}
                    className={cn("hover:bg-muted/40 flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm", selected === index && "bg-muted/60")}
                  >
                    <span className="text-muted-foreground w-12 shrink-0 tabular-nums text-xs">
                      {item.at_ms === null ? "—" : formatClock(Math.floor(item.at_ms / 1000))}
                    </span>
                    <Icon size={15} className={cn("mt-0.5 shrink-0", TONE[item.provenance])} aria-hidden />
                    <span className="min-w-0 flex-1">
                      {item.kind === "ai" ? <span className="sr-only">AI: </span> : null}
                      {item.text.charAt(0).toUpperCase() + item.text.slice(1)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <aside data-cy="timeline-inspector" aria-label="Selected step" className="bg-card rounded-xl border p-4 text-sm lg:self-start">
        {chosen ? (
          <div className="space-y-2">
            <p className="font-semibold">{chosen.text.charAt(0).toUpperCase() + chosen.text.slice(1)}</p>
            <p className={cn("text-xs font-medium", TONE[chosen.provenance])}>
              {chosen.provenance === "ai" ? "AI inference" : chosen.provenance === "verified" ? "Verified by a system" : chosen.provenance === "failed" ? "Failed" : chosen.provenance === "pending" ? "Pending" : "System event"}
            </p>
            {Object.keys(chosen.payload).length ? (
              <pre className="bg-muted overflow-x-auto rounded-lg p-2 font-mono text-xs">{JSON.stringify(chosen.payload, null, 2)}</pre>
            ) : (
              <p className="text-muted-foreground text-xs">No details recorded for this step.</p>
            )}
          </div>
        ) : (
          <p className="text-muted-foreground">Select a step to see what happened and where the information came from.</p>
        )}
      </aside>
    </section>
  );
}
