"use client";

import { useEffect, useMemo, useRef } from "react";
import { useSession } from "@livekit/components-react";
import { TokenSource } from "livekit-client";
import { useTheme } from "next-themes";

import { AgentSessionProvider } from "@/components/agents-ui/agent-session-provider";
import { AgentSessionView_01 } from "@/components/agents-ui/blocks/agent-session-view-01";
import { StartAudioButton } from "@/components/agents-ui/start-audio-button";

type VoiceAgentSessionProps = {
  url: string;
  token: string;
  onDisconnected: () => void;
};

function VoiceAgentSessionInner({
  url,
  token,
  onDisconnected,
}: VoiceAgentSessionProps) {
  const { resolvedTheme } = useTheme();
  const themeMode = resolvedTheme === "dark" ? "dark" : "light";
  const hasConnectedRef = useRef(false);
  const endedRef = useRef(false);

  const tokenSource = useMemo(
    () =>
      TokenSource.literal({
        serverUrl: url,
        participantToken: token,
      }),
    [url, token],
  );

  const session = useSession(tokenSource);
  const onDisconnectedRef = useRef(onDisconnected);
  onDisconnectedRef.current = onDisconnected;

  useEffect(() => {
    endedRef.current = false;
    hasConnectedRef.current = false;
    void session.start().catch((error: unknown) => {
      console.error("Voice agent session failed to start", error);
      if (!endedRef.current) {
        endedRef.current = true;
        onDisconnectedRef.current();
      }
    });

    return () => {
      void session.end();
    };
    // Remount key on url/token change; start/end only on mount for this credential set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (session.isConnected) {
      hasConnectedRef.current = true;
      return;
    }
    if (hasConnectedRef.current && !endedRef.current) {
      endedRef.current = true;
      onDisconnectedRef.current();
    }
  }, [session.isConnected]);

  const handleDisconnect = () => {
    if (endedRef.current) return;
    endedRef.current = true;
    onDisconnectedRef.current();
  };

  return (
    <AgentSessionProvider session={session}>
      <div className="relative h-[min(70vh,640px)] min-h-[420px] w-full overflow-hidden rounded-xl border bg-background">
        <div className="absolute top-3 left-1/2 z-20 -translate-x-1/2">
          <StartAudioButton label="Click to enable audio" variant="secondary" size="sm" />
        </div>
        <AgentSessionView_01
          themeMode={themeMode}
          preConnectMessage="Agent is connecting — say hello once it is listening"
          isPreConnectBufferEnabled
          controls={{
            leave: true,
            microphone: true,
            chat: true,
            camera: false,
            screenShare: false,
          }}
          audioVisualizer={
            themeMode === "dark"
              ? { type: "radial", size: "xl" }
              : { type: "aura", size: "xl", colorShift: 0.12 }
          }
          onDisconnect={handleDisconnect}
        />
      </div>
    </AgentSessionProvider>
  );
}

export function VoiceAgentSession(props: VoiceAgentSessionProps) {
  // Remount when credentials change so TokenSource.literal + useSession reset cleanly.
  return <VoiceAgentSessionInner key={`${props.url}:${props.token.slice(0, 24)}`} {...props} />;
}
