"use client";

import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionQualityIndicator,
  useConnectionState,
  useLocalParticipant,
  useRoomContext,
} from "@livekit/components-react";
import { ConnectionQuality, ConnectionState } from "livekit-client";
import { ArrowRightLeft, Mic, MicOff, PhoneOff, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { isDegraded, qualityLabel, useCallQuality, useLiveKitCallStats } from "@/lib/call-quality";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<string, string> = {
  [ConnectionState.Connecting]: "Connecting",
  [ConnectionState.Connected]: "Live",
  [ConnectionState.Reconnecting]: "Reconnecting",
  [ConnectionState.SignalReconnecting]: "Reconnecting",
  [ConnectionState.Disconnected]: "Ended",
};

const QUALITY_LABEL: Record<string, string> = {
  [ConnectionQuality.Excellent]: "Excellent audio",
  [ConnectionQuality.Good]: "Good audio",
  [ConnectionQuality.Poor]: "Poor audio",
  [ConnectionQuality.Lost]: "Audio lost",
  [ConnectionQuality.Unknown]: "Measuring audio…",
};

function DockControls({
  seconds,
  who,
  onTransfer,
  onEvent,
  onEnd,
}: {
  seconds: number;
  who: string;
  onTransfer: () => void;
  onEvent: (text: string) => void;
  onEnd: () => void;
}) {
  const room = useRoomContext();
  const state = useConnectionState();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const { quality } = useConnectionQualityIndicator({ participant: localParticipant });
  useLiveKitCallStats();
  const stats = useCallQuality();
  const degraded = isDegraded(stats);
  const wasDegraded = useRef(false);
  const last = useRef<string>("");
  const [micProblem, setMicProblem] = useState("");

  // Publish the mic ourselves so a blocked or missing microphone is explained, not an uncaught error.
  const setMic = useCallback(
    async (enabled: boolean) => {
      try {
        await localParticipant.setMicrophoneEnabled(enabled);
        setMicProblem("");
      } catch {
        setMicProblem("We couldn’t use your microphone. Allow microphone access in the browser, then press Unmute.");
        onEvent("Microphone unavailable");
      }
    },
    [localParticipant, onEvent],
  );
  useEffect(() => {
    if (state === ConnectionState.Connected) void setMic(true);
    // Only when the connection first becomes live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Log connection changes on the timeline so degradation is never silent.
  useEffect(() => {
    if (last.current === state) return;
    last.current = state;
    const label = STATE_LABEL[state];
    if (label) onEvent(state === ConnectionState.Connected ? "Connected to the call" : state === ConnectionState.Reconnecting ? "Connection dropped, reconnecting…" : `Call ${label.toLowerCase()}`);
  }, [state, onEvent]);

  // Each degrade episode is logged once, and so is the recovery (INT-54, PRIN-20).
  useEffect(() => {
    if (degraded === wasDegraded.current) return;
    wasDegraded.current = degraded;
    if (degraded) onEvent(`Audio degraded: ${qualityLabel(stats).replace(/^Poor audio · /, "")}`);
    else onEvent("Audio recovered");
  }, [degraded, stats, onEvent]);

  const reconnecting = state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting || quality === ConnectionQuality.Lost;
  const unstable = reconnecting || degraded;

  return (
    <>
      {unstable ? (
        <div data-cy="degrade-strip" role="status" className="absolute inset-x-0 bottom-full flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-degraded/40 bg-degraded-bg px-4 py-1.5 text-xs text-degraded">
          <TriangleAlert size={13} aria-hidden />
          <b>{reconnecting ? "Reconnecting audio" : qualityLabel(stats)}.</b>
          <span>
            Stay on the line and tell the customer you may break up. If it doesn’t improve, ask for a number to call them back on and end
            the call; it clears when audio recovers.
          </span>
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{who}</p>
        <p className="text-muted-foreground text-xs">
          <span data-cy="dock-state" className={cn("font-medium", state === ConnectionState.Connected && "text-verified")}>
            {STATE_LABEL[state] ?? "Connecting"}
          </span>{" "}
          · <span className="tabular-nums">{formatClock(seconds)}</span>
        </p>
      </div>
      {micProblem ? (
        <span data-cy="dock-mic-problem" role="alert" className="max-w-56 text-xs text-degraded">
          {micProblem}
        </span>
      ) : null}
      <span data-cy="dock-quality" className={cn("hidden rounded-full border px-2.5 py-1 text-xs sm:inline", unstable && "border-degraded/50 text-degraded")}>
        {stats.loss !== null || stats.rttMs !== null ? qualityLabel(stats) : (QUALITY_LABEL[quality] ?? "Measuring audio…")}
      </span>
      <DockShortcuts
        onMute={() => void setMic(!isMicrophoneEnabled)}
        onTransfer={onTransfer}
        onEnd={() => {
          void room.disconnect();
          onEnd();
        }}
      />
      <div className="flex items-center gap-2">
        <Button
          data-cy="dock-mute"
          title="Mute or unmute (Shift+M)"
          variant="outline"
          size="lg"
          aria-pressed={!isMicrophoneEnabled}
          onClick={() => void setMic(!isMicrophoneEnabled)}
        >
          {isMicrophoneEnabled ? <Mic /> : <MicOff />}
          {isMicrophoneEnabled ? "Mute" : "Unmute"}
        </Button>
        <Button data-cy="dock-transfer" title="Transfer (Shift+T)" variant="outline" size="lg" onClick={onTransfer}>
          <ArrowRightLeft /> Transfer
        </Button>
        <Button
          data-cy="dock-end"
          title="End call (Shift+E)"
          variant="destructive"
          size="lg"
          onClick={() => {
            void room.disconnect();
            onEnd();
          }}
        >
          <PhoneOff /> End call
        </Button>
      </div>
    </>
  );
}

/**
 * Zone 3: pinned comms dock. Fixed height so content never hides under it.
 * While live it owns the LiveKit room; after the call it collapses to a slim "After call" bar.
 */
export function CommsDock({
  phase,
  join,
  seconds,
  who,
  onTransfer,
  onEvent,
  onDisconnected,
  onEnd,
}: {
  phase: "live" | "wrapup";
  join: { url: string; token: string } | null;
  seconds: number;
  who: string;
  onTransfer: () => void;
  onEvent: (text: string) => void;
  onDisconnected: () => void;
  onEnd: () => void;
}) {
  return (
    <div
      data-cy="desk-dock"
      role="region"
      aria-label="Call controls"
      className="bg-surface/95 sticky bottom-0 z-20 -mx-4 mt-4 flex h-[72px] items-center gap-4 border-t px-4 backdrop-blur md:-mx-6 md:px-6"
    >
      {phase === "live" && join ? (
        <LiveKitRoom
          serverUrl={join.url}
          token={join.token}
          connect
          audio={false}
          video={false}
          className="contents"
          onDisconnected={onDisconnected}
          onError={(error) => onEvent(`Call error: ${error.message}`)}
          onMediaDeviceFailure={() => onEvent("Microphone unavailable. Allow microphone access in your browser, then rejoin.")}
        >
          <DockControls seconds={seconds} who={who} onTransfer={onTransfer} onEvent={onEvent} onEnd={onEnd} />
          <RoomAudioRenderer />
        </LiveKitRoom>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{who}</p>
            <p className="text-muted-foreground text-xs">
              <span data-cy="dock-state" className="font-medium">After call</span> · <span className="tabular-nums">{formatClock(seconds)}</span> · Presence stays on “After call” until you confirm the wrap-up.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

/** Dock keys (INT-12/15/16): Shift+M mute, Shift+T transfer, Shift+E end. Ignored while typing or in a dialog. */
function DockShortcuts({ onMute, onTransfer, onEnd }: { onMute: () => void; onTransfer: () => void; onEnd: () => void }) {
  const handlers = useRef({ onMute, onTransfer, onEnd });
  handlers.current = { onMute, onTransfer, onEnd };
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      const key = event.key.toLowerCase();
      if (key === "m") handlers.current.onMute();
      else if (key === "t") handlers.current.onTransfer();
      else if (key === "e") handlers.current.onEnd();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
