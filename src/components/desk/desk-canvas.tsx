"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { CommsDock } from "@/components/desk/comms-dock";
import { useDeskLayout } from "@/components/desk/desk-layout";
import { MessageDock } from "@/components/desk/message-dock";
import { IdentityRail } from "@/components/desk/identity-rail";
import { OfferList } from "@/components/desk/offer-list";
import { Timeline } from "@/components/desk/timeline";
import { ToolsAndWrapUp } from "@/components/desk/tools-wrapup";
import { TransferDialog } from "@/components/desk/transfer-dialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { effectiveDensity, useDeskPrefs } from "@/stores/desk-prefs";
import { ApiError, tenantApi } from "@/lib/api";
import { onReconnect, subscribe, useRealtimeState } from "@/lib/realtime";
import { ringForOffer } from "@/lib/offer-alert";
import { agentAudienceCopy, MODE_TONE, type InterventionMode } from "@/lib/intervention";
import { cn } from "@/lib/utils";
import {
  loadConversation,
  loadInteractionContext,
  loadOffers,
  MESSAGING_CHANNELS,
  type DeskConversation,
  loadQueues,
  loadScreenPop,
  type InteractionContext,
  type JoinInfo,
  type Offer,
  type ScreenPop,
  type TimelineEvent,
  VERIFICATION_LABEL,
} from "@/lib/desk";

type Phase = "idle" | "live" | "wrapup";
type Active = { assignmentId: string; interactionId: string; url: string; token: string; acceptedAt: number; wrapStartedAt?: number; channel?: string };

const STORAGE_KEY = "kora.desk.call";
const OFFER_POLL_MS = 5000;
const POP_POLL_MS = 6000;

function readStored(): { active: Active; phase: Phase } | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as { active: Active; phase: Phase }) : null;
  } catch {
    return null;
  }
}

/**
 * The one Escalation canvas (S16): offers → pinned comms dock → identity, timeline, tools, wrap-up.
 * Everything here is driven by the live workspace API; nothing is scripted or stored only locally.
 */
export function DeskCanvas() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [offersError, setOffersError] = useState("");
  const [queueNames, setQueueNames] = useState<Map<string, string>>(new Map());
  const [contexts, setContexts] = useState<Map<string, InteractionContext>>(new Map());
  const [busy, setBusy] = useState(false);

  const [active, setActive] = useState<Active | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pop, setPop] = useState<ScreenPop | null>(null);
  const [context, setContext] = useState<InteractionContext | null>(null);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [now, setNow] = useState(() => Date.now());

  const [code, setCode] = useState("");
  const [notes, setNotes] = useState("");
  const [wrapBusy, setWrapBusy] = useState(false);
  const [wrapError, setWrapError] = useState("");
  const [transferOpen, setTransferOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [expiredNotice, setExpiredNotice] = useTimedNotice();
  const [phoneNotice, setPhoneNotice] = useTimedNotice();
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  // A supervisor intervening on this call (S26 · INT-81). Set only from server frames.
  const [conversation, setConversation] = useState<DeskConversation | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const layout = useDeskLayout();
  const prefs = useDeskPrefs();
  const loadPrefs = prefs.load;
  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);
  const [supervisorMode, setSupervisorMode] = useState<InterventionMode | null>(null);
  const activeInteractionRef = useRef<string | undefined>(undefined);

  const addEvent = useCallback((text: string, kind: TimelineEvent["kind"] = "system") => {
    setEvents((current) => (current[current.length - 1]?.text === text ? current : [...current, { id: `${Date.now()}-${current.length}`, at: Date.now(), kind, text }]));
  }, []);

  // Restore an in-progress call after a page reload.
  useEffect(() => {
    const stored = readStored();
    if (stored) {
      setActive(stored.active);
      setPhase(stored.phase);
      addEvent("Reconnected to your active conversation");
    }
  }, [addEvent]);

  useEffect(() => {
    try {
      if (active && phase !== "idle") window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ active, phase }));
      else window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable: the call still works, it just won't survive a reload */
    }
  }, [active, phase]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    loadQueues()
      .then((rows) => setQueueNames(new Map(rows.map((queue) => [queue.id, queue.name]))))
      .catch(() => undefined);
  }, []);

  // Offers: poll while idle. A failed poll is an error state, never "No offers".
  const refreshOffers = useCallback(async () => {
    try {
      const rows = await loadOffers();
      setOffers(rows);
      setOffersError("");
      rows.forEach((offer) => {
        loadInteractionContext(offer.interaction_id)
          .then((ctx) => setContexts((current) => (current.has(offer.interaction_id) ? current : new Map(current).set(offer.interaction_id, ctx))))
          .catch(() => undefined);
      });
    } catch {
      setOffersError("We couldn’t check for new offers. Retrying… (This is not the same as having none.)");
    }
  }, []);

  // Offers arrive by push (RT-20). Polling is only the fallback while the socket isn't live (RT §2).
  const realtime = useRealtimeState((state) => state.state);
  useEffect(() => {
    if (phase !== "idle") return;
    void refreshOffers();
    if (realtime === "live") return;
    const timer = window.setInterval(() => void refreshOffers(), OFFER_POLL_MS);
    return () => window.clearInterval(timer);
  }, [phase, refreshOffers, realtime]);

  useEffect(() => {
    const created = subscribe("offer.created", () => {
      void refreshOffers();
      ringForOffer();
    });
    const cancelled = subscribe("offer.cancelled", () => void refreshOffers());
    // Timeouts arrive as their own frame (MOB-BE-22). An offer that ran out is an
    // amber notice, never a success (INT-62).
    const expired = subscribe("offer.expired", () => {
      void refreshOffers();
      setExpiredNotice("An offer timed out and went back to the queue.");
    });
    // A voice offer answered on the agent's phone (MOB-WEB-04, M08).
    const ringCancelled = subscribe("call.ring_cancelled", (payload) => {
      if (payload.answered_on === "phone") setPhoneNotice("Answered on your phone.");
    });
    const reconnected = onReconnect(() => void refreshOffers());
    return () => {
      created();
      cancelled();
      expired();
      ringCancelled();
      reconnected();
    };
  }, [refreshOffers, setExpiredNotice, setPhoneNotice]);

  activeInteractionRef.current = active?.interactionId;
  useEffect(() => {
    const onFrame = (ended: boolean) => (payload: Record<string, unknown>) => {
      if (!payload.interaction_id || payload.interaction_id !== activeInteractionRef.current) return;
      if (ended) {
        setSupervisorMode(null);
        addEvent(payload.ended_reason === "orphaned" ? "The supervisor’s session was closed automatically" : "Your supervisor left the call");
        return;
      }
      const mode = payload.mode as InterventionMode;
      setSupervisorMode(mode);
      addEvent(agentAudienceCopy(mode));
    };
    const offs = [
      subscribe("intervention.started", onFrame(false)),
      subscribe("intervention.changed", onFrame(false)),
      subscribe("intervention.ended", onFrame(true)),
    ];
    return () => offs.forEach((off) => off());
  }, [addEvent]);
  useEffect(() => {
    if (!active) setSupervisorMode(null);
  }, [active]);

  // Tab title shows waiting offers so an agent on another tab notices (IA-71).
  useEffect(() => {
    const base = "Escalation desk · Kora";
    document.title = phase === "idle" && offers.length ? `(${offers.length}) ${base}` : base;
    return () => {
      document.title = "Kora CX";
    };
  }, [offers.length, phase]);

  // Screen-pop and interaction context for the active conversation.
  const interactionId = active?.interactionId;
  useEffect(() => {
    if (!interactionId) {
      setPop(null);
      setContext(null);
      return;
    }
    let cancelled = false;
    const load = () => {
      loadScreenPop(interactionId).then((value) => !cancelled && setPop(value)).catch(() => undefined);
    };
    load();
    loadInteractionContext(interactionId).then((value) => !cancelled && setContext(value)).catch(() => undefined);
    const timer = window.setInterval(load, POP_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [interactionId]);

  async function accept(offer: Offer) {
    setBusy(true);
    try {
      const join = await tenantApi<JoinInfo>(`/workspace/offers/${offer.id}/accept`, { method: "POST" });
      const channel = contexts.get(offer.interaction_id)?.channel ?? (await loadInteractionContext(offer.interaction_id).catch(() => null))?.channel ?? "voice";
      const messaging = MESSAGING_CHANNELS.has(channel);
      setEvents([]);
      addEvent("You accepted the offer");
      setCode("");
      setNotes("");
      setWrapError("");
      setConversation(null);
      setActive({ assignmentId: offer.id, interactionId: offer.interaction_id, url: join.livekit_url, token: join.token, acceptedAt: Date.now(), channel });
      // Messaging conversations are live without an audio room (SPACE-17).
      setPhase(messaging || (join.token && join.livekit_url) ? "live" : "wrapup");
      if (!messaging && !join.token) addEvent("No audio room was provided for this offer. You can still wrap up.");
      if (join.assistant_removed === false) {
        addEvent("The AI assistant could not be removed and may still be speaking on this call.");
        setToast("The AI assistant is still on this call. Tell your supervisor if it keeps talking.");
      }
    } catch (caught) {
      setOffersError(caught instanceof ApiError ? caught.message : "Could not accept the offer.");
      void refreshOffers();
    } finally {
      setBusy(false);
    }
  }

  async function decline(offer: Offer) {
    setBusy(true);
    try {
      await tenantApi(`/workspace/offers/${offer.id}/reject`, { method: "POST", body: JSON.stringify({ reason: "declined" }) });
      setToast("Offer declined. It returns to the queue.");
    } catch (caught) {
      setOffersError(caught instanceof ApiError ? caught.message : "Could not decline the offer.");
    } finally {
      setBusy(false);
      void refreshOffers();
    }
  }

  const callEnded = useCallback(() => {
    if (phaseRef.current !== "live") return;
    addEvent("The call ended");
    setActive((current) => (current ? { ...current, wrapStartedAt: Date.now() } : current));
    setPhase("wrapup");
  }, [addEvent]);

  async function confirmWrapUp() {
    if (!active || !code) return;
    setWrapBusy(true);
    setWrapError("");
    try {
      await tenantApi(`/workspace/interactions/${active.interactionId}/wrap-up`, { method: "POST", body: JSON.stringify({ code, notes }) });
      // Presence returns to Available only after wrap-up succeeded.
      await tenantApi("/agents/presence", { method: "PUT", body: JSON.stringify({ status: "available" }) }).catch(() => undefined);
      setActive(null);
      setPhase("idle");
      setEvents([]);
      setToast("Wrap-up saved. You’re Available for the next offer.");
    } catch (caught) {
      setWrapError(caught instanceof ApiError ? caught.message : "The wrap-up wasn’t saved. Try again.");
    } finally {
      setWrapBusy(false);
    }
  }

  // Messaging thread: pushed by interaction.updated, polled only while the socket isn't live.
  const channel = active?.channel ?? context?.channel;
  const messaging = MESSAGING_CHANNELS.has(channel ?? "");
  const refreshConversation = useCallback(() => {
    const id = activeInteractionRef.current;
    if (!id) return;
    loadConversation(id)
      .then(setConversation)
      .catch(() => addEvent("We couldn’t refresh the conversation. Retrying…"));
  }, [addEvent]);
  useEffect(() => {
    if (!interactionId || !messaging) return;
    refreshConversation();
    const off = subscribe("interaction.updated", (payload) => {
      if (payload.interaction_id === activeInteractionRef.current) refreshConversation();
    });
    const reconnected = onReconnect(refreshConversation);
    const timer = realtime === "live" ? undefined : window.setInterval(refreshConversation, 10000);
    return () => {
      off();
      reconnected();
      if (timer) window.clearInterval(timer);
    };
  }, [interactionId, messaging, realtime, refreshConversation]);

  // Shift+A accepts, Shift+D declines the first offer. Escape never declines.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!event.shiftKey || phase !== "idle" || busy || !offers[0]) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key.toLowerCase() === "a") {
        event.preventDefault();
        void accept(offers[0]);
      } else if (event.key.toLowerCase() === "d") {
        event.preventDefault();
        void decline(offers[0]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // accept/decline close over current state; re-register when the inputs change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, busy, offers]);

  const who = context?.customer?.display_name || pop?.customer_ref || pop?.from_number || "Customer";
  const startedAt = active?.acceptedAt ?? null;
  const seconds = useMemo(() => {
    if (!active) return 0;
    const from = phase === "wrapup" ? (active.wrapStartedAt ?? active.acceptedAt) : active.acceptedAt;
    return Math.max(0, Math.floor((now - from) / 1000));
  }, [active, phase, now]);
  const queueName = pop?.queue_id ? queueNames.get(pop.queue_id) : undefined;
  const density = effectiveDensity(prefs.density, channel, prefs.channelDefaults);
  const tools = (
    <ToolsAndWrapUp
      pop={pop}
      active={Boolean(active)}
      ended={phase === "wrapup"}
      code={code}
      notes={notes}
      busy={wrapBusy}
      error={wrapError}
      onCode={setCode}
      onNotes={setNotes}
      onConfirm={() => void confirmWrapUp()}
    />
  );
  const verification = pop?.verification_state ?? (pop?.customer_verified ? "cleared" : "unknown");

  return (
    <div data-cy="desk-canvas" data-layout={layout} data-density={density} className={density === "compact" ? "desk-compact space-y-3" : "space-y-4"}>
      {expiredNotice ? (
        <p data-cy="offer-expired-notice" role="status" className="border-degraded/40 bg-degraded-bg text-degraded rounded-lg border px-3 py-2 text-sm">
          {expiredNotice}
        </p>
      ) : null}
      {phoneNotice ? (
        <p data-cy="answered-on-phone-notice" role="status" className="border-info/40 bg-info-bg text-info rounded-lg border px-3 py-2 text-sm">
          {phoneNotice}
        </p>
      ) : null}
      {supervisorMode && active ? (
        <p data-cy="agent-intervention-strip" data-mode={supervisorMode} role="status" className={cn("rounded-lg border px-3 py-2 text-sm font-medium", MODE_TONE[supervisorMode])}>
          {agentAudienceCopy(supervisorMode)}
        </p>
      ) : null}
      {phase === "idle" ? (
        <OfferList offers={offers} error={offersError} names={queueNames} contexts={contexts} busy={busy} onAccept={(offer) => void accept(offer)} onDecline={(offer) => void decline(offer)} />
      ) : null}

      {layout === "unsupported" ? (
        <div data-cy="desk-narrow-notice" role="status" className="bg-card rounded-xl border p-6 text-center">
          <p className="font-semibold">Use a larger screen for the desk</p>
          <p className="text-muted-foreground mt-1 text-sm">
            The desk needs at least 768px. {active ? "Your conversation keeps running; the controls stay at the bottom." : ""}
          </p>
          <Link href="/app/interactions" className="text-brand-text mt-3 inline-block text-sm underline underline-offset-2">
            Open Conversations instead
          </Link>
        </div>
      ) : (
        <>
          {layout === "narrower" ? (
            <div data-cy="desk-identity-strip" className="bg-card flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border px-4 py-2 text-sm">
              <b className="truncate">{who}</b>
              {pop ? <span className="text-muted-foreground">{pop.from_number}</span> : null}
              {pop ? <span className={verification === "cleared" ? "text-verified" : verification === "failed" ? "text-critical" : "text-degraded"}>{VERIFICATION_LABEL[verification]}</span> : null}
              {queueName ?? context?.queue?.name ? <span className="text-muted-foreground">{queueName ?? context?.queue?.name}</span> : null}
            </div>
          ) : null}
          <div
            className={
              layout === "full"
                ? "grid gap-4 grid-cols-[280px_minmax(0,1fr)_320px]"
                : layout === "narrow"
                  ? "grid gap-4 grid-cols-[260px_minmax(0,1fr)]"
                  : "grid gap-4 grid-cols-1"
            }
          >
            {layout === "narrower" ? null : (
              <IdentityRail pop={pop} context={context} queueName={queueName} waitedSeconds={active ? Math.max(0, Math.floor((now - active.acceptedAt) / 1000)) : null} />
            )}
            <div className="min-w-0 space-y-2">
              {layout !== "full" ? (
                <div className="flex justify-end">
                  <Button data-cy="desk-tools-toggle" variant="outline" size="lg" onClick={() => setToolsOpen(true)}>
                    Tools &amp; wrap-up
                  </Button>
                </div>
              ) : null}
              <Timeline events={events} pop={pop} startedAt={startedAt} messages={messaging ? (conversation?.messages ?? []) : undefined} />
            </div>
            {layout === "full" ? tools : null}
          </div>
          {layout !== "full" ? (
            <Sheet open={toolsOpen} onOpenChange={setToolsOpen}>
              <SheetContent data-cy="desk-tools-sheet" side="right" className="w-[min(360px,90vw)] overflow-y-auto p-4">
                <SheetHeader className="p-0">
                  <SheetTitle>Tools &amp; wrap-up</SheetTitle>
                </SheetHeader>
                {tools}
              </SheetContent>
            </Sheet>
          ) : null}
        </>
      )}

      {active && phase === "live" && messaging ? (
        <MessageDock interactionId={active.interactionId} conversation={conversation} now={now} who={who} onSent={refreshConversation} onEvent={addEvent} onEnd={callEnded} />
      ) : null}
      {active && phase !== "idle" && !(messaging && phase === "live") ? (
        <CommsDock
          phase={phase}
          join={{ url: active.url, token: active.token }}
          seconds={seconds}
          who={who}
          onTransfer={() => setTransferOpen(true)}
          onEvent={addEvent}
          onDisconnected={callEnded}
          onEnd={callEnded}
        />
      ) : null}

      {active ? (
        <TransferDialog
          open={transferOpen}
          interactionId={active.interactionId}
          currentQueueId={pop?.queue_id}
          onClose={() => setTransferOpen(false)}
          onDone={(queue) => {
            setTransferOpen(false);
            void tenantApi("/agents/presence", { method: "PUT", body: JSON.stringify({ status: "available" }) }).catch(() => undefined);
            setActive(null);
            setPhase("idle");
            setEvents([]);
            setToast(`Transferred to ${queue}.`);
          }}
        />
      ) : null}
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </div>
  );
}

/** A short message that clears itself after 10 seconds. */
function useTimedNotice() {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!text) return;
    const timer = window.setTimeout(() => setText(""), 10000);
    return () => window.clearTimeout(timer);
  }, [text]);
  return [text, setText] as const;
}
