"use client";

import { useRoomContext } from "@livekit/components-react";
import { LocalAudioTrack, RemoteAudioTrack, Track } from "livekit-client";
import { useEffect, useRef } from "react";
import { create } from "zustand";

/**
 * Real call quality from LiveKit WebRTC stats (S21 · INT-54): packet loss over the last
 * sample window (received + reported by the far end) and round-trip time.
 */
export type CallQuality = {
  /** Fraction 0–1 of packets lost in the last window; null until measured. */
  loss: number | null;
  /** Round-trip time in ms; null until measured. */
  rttMs: number | null;
  source: "livekit" | "test" | null;
};

/** Past either threshold the desk shows the amber degrade strip (SPACE-16/35). */
export const LOSS_THRESHOLD = 0.05;
export const RTT_THRESHOLD_MS = 400;
const SAMPLE_MS = 2000;

export const useCallQuality = create<CallQuality & { set: (next: Partial<CallQuality>) => void; reset: () => void }>((set) => ({
  loss: null,
  rttMs: null,
  source: null,
  set: (next) => set(next),
  reset: () => set({ loss: null, rttMs: null, source: null }),
}));

export function isDegraded(quality: Pick<CallQuality, "loss" | "rttMs">): boolean {
  return (quality.loss ?? 0) >= LOSS_THRESHOLD || (quality.rttMs ?? 0) >= RTT_THRESHOLD_MS;
}

export function qualityLabel(quality: Pick<CallQuality, "loss" | "rttMs">): string {
  if (quality.loss === null && quality.rttMs === null) return "Measuring audio…";
  const parts: string[] = [];
  if (quality.loss !== null) parts.push(`${Math.round(quality.loss * 100)}% loss`);
  if (quality.rttMs !== null) parts.push(`${Math.round(quality.rttMs)} ms`);
  return `${isDegraded(quality) ? "Poor audio" : "Good audio"} · ${parts.join(" · ")}`;
}

// Test hook (S21 degrade-strip spec): window.__koraTest.setQuality({ loss: 0.12, rtt: 180 }).
if (typeof window !== "undefined") {
  const target = window as unknown as { __koraTest?: Record<string, unknown> };
  target.__koraTest = {
    ...(target.__koraTest ?? {}),
    setQuality: ({ loss = null, rtt = null }: { loss?: number | null; rtt?: number | null }) =>
      useCallQuality.getState().set({ loss, rttMs: rtt, source: "test" }),
  };
}

type Counters = { lost: number; received: number; sent: number; remoteLost: number };

/** Samples the room's audio stats every 2s while mounted inside a LiveKitRoom. */
export function useLiveKitCallStats() {
  const room = useRoomContext();
  const previous = useRef<Counters | null>(null);

  useEffect(() => {
    const quality = useCallQuality.getState();
    quality.reset();
    const timer = window.setInterval(async () => {
      // A test override wins until the test resets it.
      if (useCallQuality.getState().source === "test") return;
      const counters: Counters = { lost: 0, received: 0, sent: 0, remoteLost: 0 };
      let rtt: number | null = null;
      try {
        for (const publication of room.localParticipant.audioTrackPublications.values()) {
          const track = publication.track;
          if (track instanceof LocalAudioTrack && publication.source === Track.Source.Microphone) {
            const stats = await track.getSenderStats();
            if (stats) {
              counters.sent += stats.packetsSent ?? 0;
              counters.remoteLost += stats.packetsLost ?? 0;
              if (typeof stats.roundTripTime === "number") rtt = stats.roundTripTime * 1000;
            }
          }
        }
        for (const participant of room.remoteParticipants.values()) {
          for (const publication of participant.audioTrackPublications.values()) {
            if (publication.track instanceof RemoteAudioTrack) {
              const stats = await publication.track.getReceiverStats();
              if (stats) {
                counters.lost += stats.packetsLost ?? 0;
                counters.received += stats.packetsReceived ?? 0;
              }
            }
          }
        }
      } catch {
        return; // stats unavailable this tick; keep the last measurement
      }
      const before = previous.current;
      previous.current = counters;
      if (!before) {
        useCallQuality.getState().set({ rttMs: rtt, source: "livekit" });
        return;
      }
      const lost = Math.max(0, counters.lost - before.lost) + Math.max(0, counters.remoteLost - before.remoteLost);
      const total = lost + Math.max(0, counters.received - before.received) + Math.max(0, counters.sent - before.sent);
      useCallQuality.getState().set({ loss: total > 0 ? lost / total : null, rttMs: rtt, source: "livekit" });
    }, SAMPLE_MS);
    return () => {
      window.clearInterval(timer);
      previous.current = null;
    };
  }, [room]);
}
