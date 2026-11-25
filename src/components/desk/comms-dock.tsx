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

  const unstable = state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting || quality === ConnectionQuality.Poor || quality === ConnectionQuality.Lost;

  return (
    <>
      {unstable ? (
        <div role="status" className="absolute inset-x-0 bottom-full flex items-center gap-2 border-t border-amber-500/40 bg-amber-500/15 px-4 py-1.5 text-xs text-amber-900 dark:text-amber-200">
          <TriangleAlert size={13} /> Audio is unstable. Stay on the line; the call reconnects automatically. Check your network if it keeps happening.
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{who}</p>
        <p className="text-muted-foreground text-xs">
          <span data-cy="dock-state" className={cn("font-medium", state === ConnectionState.Connected && "text-emerald-600 dark:text-emerald-400")}>
            {STATE_LABEL[state] ?? "Connecting"}
          </span>{" "}
          · <span className="tabular-nums">{formatClock(seconds)}</span>
        </p>
      </div>
      {micProblem ? (
        <span data-cy="dock-mic-problem" role="alert" className="max-w-56 text-xs text-amber-800 dark:text-amber-300">
          {micProblem}
        </span>
      ) : null}
      <span data-cy="dock-quality" className={cn("hidden rounded-full border px-2.5 py-1 text-xs sm:inline", unstable && "border-amber-500/50 text-amber-800 dark:text-amber-300")}>
        {QUALITY_LABEL[quality] ?? "Measuring audio…"}
      </span>
      <div className="flex items-center gap-2">
        <Button
          data-cy="dock-mute"
          variant="outline"
          size="lg"
          aria-pressed={!isMicrophoneEnabled}
          onClick={() => void setMic(!isMicrophoneEnabled)}
        >
          {isMicrophoneEnabled ? <Mic /> : <MicOff />}
          {isMicrophoneEnabled ? "Mute" : "Unmute"}
        </Button>
        <Button data-cy="dock-transfer" variant="outline" size="lg" onClick={onTransfer}>
          <ArrowRightLeft /> Transfer
        </Button>
        <Button
          data-cy="dock-end"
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
