"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ApiError } from "@/lib/api";
import { MODE_LABEL, startIntervention, type InterventionMode } from "@/lib/intervention";
import { useInterventionStore } from "@/stores/intervention";

const MODE_HINT: Record<InterventionMode, string> = {
  monitor: "Listen only. Nobody hears you.",
  whisper: "Only the agent hears you.",
  barge: "Everyone on the call hears you.",
  takeover: "You own the call; the agent leaves.",
};

/**
 * Start an intervention (S26). "Listen live" starts Monitor; the menu offers the speaking modes.
 * Each opens the intervention desk (SPACE-20). Errors are reported, never swallowed.
 */
export function InterventionStart({
  interactionId,
  customerName,
  onError,
  size = "sm",
  openDesk = true,
}: {
  interactionId: string;
  customerName: string;
  onError: (message: string) => void;
  size?: "sm" | "default";
  openDesk?: boolean;
}) {
  const router = useRouter();
  const begin = useInterventionStore((state) => state.start);
  const active = useInterventionStore((state) => state.session);
  const [busy, setBusy] = useState(false);

  async function start(mode: InterventionMode) {
    if (mode === "takeover" && !window.confirm("Take over this call? The agent leaves the call and you own it.")) return;
    setBusy(true);
    onError("");
    try {
      const joined = await startIntervention(interactionId, mode);
      begin({
        id: joined.id,
        interactionId,
        customerName,
        agentName: joined.agent_name,
        mode: joined.mode,
        url: joined.livekit_url ?? "",
        token: joined.token ?? "",
        startedAt: joined.started_at ? new Date(joined.started_at).getTime() : Date.now(),
      });
      if (openDesk) router.push(`/app/supervisor/intervene/${interactionId}`);
    } catch (caught) {
      onError(caught instanceof ApiError ? caught.message : "Could not join the conversation.");
    } finally {
      setBusy(false);
    }
  }

  const elsewhere = Boolean(active && active.interactionId !== interactionId);
  return (
    <span className="inline-flex items-center">
      <Button
        data-cy="listen-live"
        size={size}
        variant="outline"
        className="rounded-r-none"
        disabled={busy || elsewhere}
        title={elsewhere ? "Stop your current intervention first" : MODE_HINT.monitor}
        onClick={() => void start("monitor")}
      >
        Listen live
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button data-cy="intervene-menu" size={size} variant="outline" className="rounded-l-none border-l-0 px-2" disabled={busy || elsewhere} aria-label="More ways to join">
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {(["whisper", "barge", "takeover"] as const).map((mode) => (
            <DropdownMenuItem key={mode} data-cy={`intervene-${mode}`} onSelect={() => void start(mode)}>
              <span className="flex flex-col">
                <span className="font-medium">{MODE_LABEL[mode]}</span>
                <span className="text-muted-foreground text-xs">{MODE_HINT[mode]}</span>
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
