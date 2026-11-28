"use client";

import { LiveKitRoom, RoomAudioRenderer, useConnectionState, useLocalParticipant, useRoomContext } from "@livekit/components-react";
import { ConnectionState, createLocalAudioTrack, Track, type LocalAudioTrack } from "livekit-client";
import { Ear, Megaphone, Mic, MicOff, PhoneIncoming, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { formatClock } from "@/lib/format";
import {
  INTERVENTION_MODES,
  MODE_LABEL,
  MODE_TONE,
  changeIntervention,
  speaks,
  stopIntervention,
  supervisorAudienceCopy,
  syncIntervention,
  type InterventionMode,
} from "@/lib/intervention";
import { cn } from "@/lib/utils";
import { useInterventionStore } from "@/stores/intervention";

const MODE_ICON: Record<InterventionMode, typeof Ear> = {
  monitor: Ear,
  whisper: PhoneIncoming,
  barge: Megaphone,
  takeover: UserRoundCog,
};

/**
 * Publishes the supervisor's mic only in a speaking mode, and only after the API has set the
 * audience: the track is published muted, the server re-applies who may subscribe (sync), then
 * it is unmuted. Back to Monitor, the server revokes publish and we unpublish too.
 */
function MicBridge({ interventionId, mode, muted, onError }: { interventionId: string; mode: InterventionMode; muted: boolean; onError: (text: string) => void }) {
  const room = useRoomContext();
  const state = useConnectionState();
  const { localParticipant } = useLocalParticipant();
  const track = useRef<LocalAudioTrack | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (state !== ConnectionState.Connected) return;
    let cancelled = false;
    async function apply() {
      if (!speaks(mode)) {
        if (track.current) {
          await localParticipant.unpublishTrack(track.current).catch(() => undefined);
          track.current.stop();
          track.current = null;
        }
        setReady(false);
        return;
      }
      try {
        if (!track.current) {
          const created = await createLocalAudioTrack();
          await created.mute();
          await localParticipant.publishTrack(created, { source: Track.Source.Microphone });
          track.current = created;
        }
        await syncIntervention(interventionId);
        if (!cancelled) setReady(true);
      } catch (caught) {
        setReady(false);
        onError(caught instanceof ApiError ? caught.message : "We couldn’t use your microphone. Allow microphone access, then try again.");
      }
    }
    void apply();
    return () => {
      cancelled = true;
    };
  }, [state, mode, interventionId, localParticipant, onError]);

  useEffect(() => {
    const current = track.current;
    if (!current) return;
    if (ready && !muted) void current.unmute();
    else void current.mute();
  }, [ready, muted]);

  useEffect(
    () => () => {
      track.current?.stop();
    },
    [room],
  );
  return null;
}

/**
 * In-flow strip under the header (INT-80): the mode, who hears whom in plain words, elapsed
 * time, in-place mode changes and Stop. Colours per INT §8; never coral or violet (INT-82).
 */
export function InterventionStrip() {
  const { session, micMuted, error, setMode, setMicMuted, setError, stop } = useInterventionStore();
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  if (!session) return null;
  const Icon = MODE_ICON[session.mode];
  const audience = supervisorAudienceCopy(session.mode, session.agentName);
  const elapsed = Math.max(0, Math.floor((now - session.startedAt) / 1000));

  async function change(mode: InterventionMode) {
    if (!session || mode === session.mode) return;
    if (mode === "takeover" && !window.confirm("Take over this call? The agent leaves the call and you own it.")) return;
    setBusy(true);
    try {
      const next = await changeIntervention(session.id, mode);
      setMode(next.mode);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The mode didn’t change. You’re still in the previous mode.");
    } finally {
      setBusy(false);
    }
  }

  async function end() {
    if (!session) return;
    setBusy(true);
    try {
      await stopIntervention(session.id);
    } catch {
      /* the server closes it when the media ends (orphan sweep); leave the room regardless */
    } finally {
      setBusy(false);
      stop();
    }
  }

  return (
    <div
      data-cy="intervention-strip"
      data-mode={session.mode}
      role="status"
      className={cn("flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 text-sm", MODE_TONE[session.mode])}
    >
      <Icon size={15} aria-hidden />
      <span className="min-w-0 flex-1">
        <b>{MODE_LABEL[session.mode]}</b> · {session.customerName} ·{" "}
        <span data-cy="intervention-audience">{audience}</span> ·{" "}
        <span data-cy="intervention-elapsed" className="tabular-nums">{formatClock(elapsed)}</span>{" "}
        <Link href={`/app/supervisor/intervene/${session.interactionId}`} className="underline underline-offset-2">
          Open desk
        </Link>
        {error ? (
          <span data-cy="intervention-error" role="alert" className="block text-xs">
            {error}
          </span>
        ) : null}
      </span>
      <div role="group" aria-label="Intervention mode" className="flex flex-wrap gap-1">
        {INTERVENTION_MODES.map((mode) => (
          <Button
            key={mode}
            data-cy={`intervention-mode-${mode}`}
            size="sm"
            variant={mode === session.mode ? "secondary" : "ghost"}
            aria-pressed={mode === session.mode}
            disabled={busy}
            onClick={() => void change(mode)}
          >
            {MODE_LABEL[mode]}
          </Button>
        ))}
      </div>
      {speaks(session.mode) ? (
        <Button data-cy="intervention-mic" size="sm" variant="outline" aria-pressed={micMuted} onClick={() => setMicMuted(!micMuted)}>
          {micMuted ? <MicOff /> : <Mic />} {micMuted ? "Unmute" : "Mute"}
        </Button>
      ) : null}
      <Button data-cy="intervention-stop" size="sm" variant="secondary" disabled={busy} onClick={() => void end()}>
        Stop
      </Button>
      {session.token && session.url ? (
        <LiveKitRoom
          serverUrl={session.url}
          token={session.token}
          connect
          audio={false}
          video={false}
          onDisconnected={() => setError("You’re not connected to the call audio. Press Stop to close the intervention.")}
          className="contents"
        >
          <MicBridge interventionId={session.id} mode={session.mode} muted={micMuted} onError={setError} />
          <RoomAudioRenderer />
        </LiveKitRoom>
      ) : null}
    </div>
  );
}
