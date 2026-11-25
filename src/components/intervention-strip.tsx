"use client";

import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import { Eye } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useInterventionStore } from "@/stores/intervention";

/**
 * In-flow strip under the header (not a floating overlay). Monitor is listen-only:
 * the supervisor joins the room without publishing audio. Uses neutral info chrome,
 * never the brand coral or the AI violet.
 */
export function InterventionStrip() {
  const { monitor, stop } = useInterventionStore();
  if (!monitor) return null;
  return (
    <div data-cy="intervention-strip" role="status" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 bg-sky-700 px-4 py-2 text-sm text-white">
      <Eye size={15} aria-hidden />
      <span className="min-w-0 flex-1">
        <b>Listening in</b> to {monitor.customerName}. You can hear the conversation; they can’t hear you.{" "}
        <Link href={`/app/interactions/${monitor.interactionId}`} className="underline underline-offset-2">
          View details
        </Link>
      </span>
      <Button data-cy="intervention-stop" size="sm" variant="secondary" onClick={stop}>
        Stop listening
      </Button>
      <LiveKitRoom serverUrl={monitor.url} token={monitor.token} connect audio={false} video={false} onDisconnected={stop} className="contents">
        <RoomAudioRenderer />
      </LiveKitRoom>
    </div>
  );
}
