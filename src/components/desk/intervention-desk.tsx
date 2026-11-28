"use client";

import { ArrowRightLeft, Mic, MicOff, Square } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { IdentityRail } from "@/components/desk/identity-rail";
import { Timeline } from "@/components/desk/timeline";
import { ToolsAndWrapUp } from "@/components/desk/tools-wrapup";
import { TransferDialog } from "@/components/desk/transfer-dialog";
import { InterventionStart } from "@/components/intervention-start";
import { Button } from "@/components/ui/button";
import { ApiError, tenantApi } from "@/lib/api";
import { loadInteractionContext, loadScreenPop, type InteractionContext, type ScreenPop, type TimelineEvent } from "@/lib/desk";
import { formatClock } from "@/lib/format";
import { MODE_LABEL, MODE_TONE, speaks, stopIntervention, supervisorAudienceCopy } from "@/lib/intervention";
import { onReconnect, subscribe } from "@/lib/realtime";
import { cn } from "@/lib/utils";
import { useInterventionStore } from "@/stores/intervention";

type ServerItem = { kind: string; at: string | null; text: string; provenance: string };

function toEvents(items: ServerItem[]): TimelineEvent[] {
  return items.map((item, index) => ({
    id: `srv-${index}`,
    at: item.at ? new Date(item.at).getTime() : 0,
    kind: item.kind === "ai" ? "ai" : item.kind === "tool" ? "tool" : "system",
    text: item.text,
  }));
}

/**
 * The same four zones as the agent desk, for one conversation a supervisor is in (SPACE-20).
 * The dock shows only what the mode permits (INT §8): Monitor → Stop; Whisper/Barge → Mic, Stop;
 * Take over → the full dock (Mic, Transfer, wrap-up, Stop). The audio itself lives in the strip.
 */
export function InterventionDesk({ interactionId }: { interactionId: string }) {
  const { session, micMuted, setMicMuted, stop } = useInterventionStore();
  const mine = session && session.interactionId === interactionId ? session : null;
  const [pop, setPop] = useState<ScreenPop | null>(null);
  const [context, setContext] = useState<InteractionContext | null>(null);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loadError, setLoadError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [transferOpen, setTransferOpen] = useState(false);
  const [code, setCode] = useState("");
  const [notes, setNotes] = useState("");
  const [wrapBusy, setWrapBusy] = useState(false);
  const [wrapError, setWrapError] = useState("");
  const [toast, setToast] = useState("");

  const refresh = useCallback(() => {
    loadScreenPop(interactionId)
      .then((value) => {
        setPop(value);
        setLoadError("");
      })
      .catch(() => setLoadError("We couldn’t load this conversation. Retrying…"));
    loadInteractionContext(interactionId).then(setContext).catch(() => undefined);
    tenantApi<{ items: ServerItem[] }>(`/interactions/${interactionId}/timeline`)
      .then((value) => setEvents(toEvents(value.items ?? [])))
      .catch(() => undefined);
  }, [interactionId]);

  useEffect(() => {
    refresh();
    const offs = [
      subscribe("intervention.started", refresh),
      subscribe("intervention.changed", refresh),
      subscribe("intervention.ended", refresh),
      subscribe("interaction.updated", refresh),
      onReconnect(refresh),
    ];
    return () => offs.forEach((off) => off());
  }, [refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const who = context?.customer?.display_name || pop?.customer_ref || pop?.from_number || "Customer";
  const seconds = mine ? Math.max(0, Math.floor((now - mine.startedAt) / 1000)) : 0;
  const owns = mine?.mode === "takeover";
  const audience = mine ? supervisorAudienceCopy(mine.mode, mine.agentName) : "";

  async function confirmWrapUp() {
    if (!code) return;
    setWrapBusy(true);
    setWrapError("");
    try {
      await tenantApi(`/workspace/interactions/${interactionId}/wrap-up`, { method: "POST", body: JSON.stringify({ code, notes }) });
      if (mine) await stopIntervention(mine.id).catch(() => undefined);
      stop();
      setToast("Wrap-up saved and the intervention closed.");
    } catch (caught) {
      setWrapError(caught instanceof ApiError ? caught.message : "The wrap-up wasn’t saved. Try again.");
    } finally {
      setWrapBusy(false);
    }
  }

  async function end() {
    if (!mine) return;
    await stopIntervention(mine.id).catch(() => undefined);
    stop();
  }

  return (
    <div data-cy="intervention-desk" data-mode={mine?.mode ?? "none"} className="space-y-4">
      {loadError ? (
        <p role="alert" className="border-critical/40 bg-critical-bg text-critical rounded-lg border px-3 py-2 text-sm">
          {loadError}
        </p>
      ) : null}
      {!mine ? (
        <div className="bg-card flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
          <span className="flex-1">You’re not in this conversation. Join to listen, whisper, barge or take over.</span>
          <InterventionStart interactionId={interactionId} customerName={who} onError={setJoinError} openDesk={false} />
          {joinError ? (
            <span role="alert" className="text-critical basis-full text-xs">
              {joinError}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)_320px]">
        <IdentityRail pop={pop} context={context} queueName={context?.queue?.name} waitedSeconds={null} />
        <Timeline events={events} pop={null} startedAt={events[0]?.at || null} />
        <ToolsAndWrapUp
          pop={pop}
          active={owns}
          ended={owns}
          code={code}
          notes={notes}
          busy={wrapBusy}
          error={wrapError}
          onCode={setCode}
          onNotes={setNotes}
          onConfirm={() => void confirmWrapUp()}
        />
      </div>

      {mine ? (
        <div
          data-cy="intervention-dock"
          role="region"
          aria-label="Intervention controls"
          className={cn("sticky bottom-0 z-20 -mx-4 mt-4 flex min-h-[72px] flex-wrap items-center gap-3 border-t px-4 py-2 md:-mx-6 md:px-6", MODE_TONE[mine.mode])}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {MODE_LABEL[mine.mode]} · {who}
            </p>
            <p className="text-xs">
              {audience} · <span className="tabular-nums">{formatClock(seconds)}</span>
            </p>
          </div>
          {speaks(mine.mode) ? (
            <Button data-cy="intervention-dock-mic" variant="outline" size="lg" aria-pressed={micMuted} onClick={() => setMicMuted(!micMuted)}>
              {micMuted ? <MicOff /> : <Mic />} {micMuted ? "Unmute" : "Mute"}
            </Button>
          ) : null}
          {owns ? (
            <Button data-cy="intervention-dock-transfer" variant="outline" size="lg" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft /> Transfer
            </Button>
          ) : null}
          <Button data-cy="intervention-dock-stop" variant="secondary" size="lg" onClick={() => void end()}>
            <Square /> Stop
          </Button>
        </div>
      ) : null}

      {owns ? (
        <TransferDialog
          open={transferOpen}
          interactionId={interactionId}
          currentQueueId={pop?.queue_id}
          onClose={() => setTransferOpen(false)}
          onDone={(queue) => {
            setTransferOpen(false);
            void end();
            setToast(`Transferred to ${queue}.`);
          }}
        />
      ) : null}
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      <p className="text-muted-foreground text-xs">
        <Link href="/app/supervisor" className="underline underline-offset-2">
          Back to the floor
        </Link>
      </p>
    </div>
  );
}
