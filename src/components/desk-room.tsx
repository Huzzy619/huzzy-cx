"use client";

import {
  BarVisualizer,
  ControlBar,
  LiveKitRoom,
  RoomAudioRenderer,
  useTracks,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { Track } from "livekit-client";

function RoomAudio() {
  const tracks = useTracks(
    [Track.Source.Microphone, Track.Source.Unknown],
    { onlySubscribed: true },
  );
  const remote = tracks.find((track) => !track.participant.isLocal) ?? tracks[0];
  return (
    <div className="space-y-4">
      <RoomAudioRenderer />
      {remote ? <BarVisualizer track={remote} barCount={12} className="h-24" /> : null}
      <ControlBar
        variation="minimal"
        controls={{ microphone: true, camera: false, screenShare: false, chat: false, leave: true }}
      />
    </div>
  );
}

export function DeskRoom({
  url,
  token,
  onDisconnected,
}: {
  url: string;
  token: string;
  onDisconnected: () => void;
}) {
  return (
    <LiveKitRoom
      serverUrl={url}
      token={token}
      connect
      audio
      video={false}
      onDisconnected={onDisconnected}
    >
      <RoomAudio />
    </LiveKitRoom>
  );
}
