"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { connectRealtime, disconnectRealtime, useRealtimeState } from "@/lib/realtime";

/**
 * Appears only when live updates are stale (SPACE-05, RT §3): reconnecting, failed, or the browser is
 * offline. Never shown while healthy, and never an "all systems operational" claim.
 */
export function ConnectionStrip() {
  const state = useRealtimeState((s) => s.state);
  const since = useRealtimeState((s) => s.since);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline && state !== "reconnecting" && state !== "failed") return null;

  const failed = state === "failed";
  const asOf = since ? new Date(since).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <div
      data-cy="connection-strip"
      role="status"
      className="border-degraded/40 bg-degraded-bg text-degraded flex shrink-0 items-center gap-2 border-b px-4 py-1.5 text-sm"
    >
      {offline ? <WifiOff size={14} aria-hidden /> : <RefreshCw size={14} aria-hidden className={failed ? "" : "animate-spin"} />}
      <span className="flex-1">
        {offline
          ? "You’re offline. Live updates resume when the connection is back."
          : failed
            ? `Live updates unavailable. Showing data as of ${asOf}.`
            : "Reconnecting live updates… Some data may be out of date."}
      </span>
      {failed && !offline ? (
        <Button
          size="sm"
          variant="outline"
          className="h-7"
          onClick={() => {
            disconnectRealtime();
            connectRealtime();
          }}
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}
