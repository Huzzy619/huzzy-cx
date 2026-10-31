"use client";

import {
  Activity,
  ChevronDown,
  Grid3x3,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Radio,
  Signal,
  SignalLow,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TransferDialog } from "@/components/transfer-dialog";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/format";
import { maskPII } from "@/lib/pii";
import { cn } from "@/lib/utils";
import { sttScript } from "@/lib/workspace-data";
import { useInteractionStore } from "@/stores/interaction";
import { usePresenceStore } from "@/stores/presence";
import { useSoftphoneStore } from "@/stores/softphone";
import type { DeliveryMode } from "@/stores/presence";

const deliveryOptions: { value: DeliveryMode; label: string }[] = [
  { value: "webrtc", label: "Browser (WebRTC)" },
  { value: "sip_device", label: "Desk phone (SIP)" },
  { value: "pstn_forward", label: "Mobile (PSTN forward)" },
];

export function SoftphoneDock() {
  const { call, callSeconds, tickCall, endCall, openAcw, pushStt, sttLines } = useInteractionStore();
  const {
    isMuted, isOnHold, packetLossPercent, roundTripTimeMs, dtmfBuffer, degraded, degradeDismissed,
    toggleMute, toggleHold, sendDtmfTone, setTelemetry, setDegraded, dismissDegrade,
  } = useSoftphoneStore();
  const { setPresence } = usePresenceStore();
  const { deliveryMode, setDeliveryMode } = usePresenceStore();
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const sttIndex = useRef(0);

  useEffect(() => {
    if (!call) return;
    const timer = window.setInterval(() => tickCall(), 1000);
    const stt = window.setInterval(() => {
      const line = sttScript[sttIndex.current % sttScript.length];
      sttIndex.current += 1;
      pushStt({ time: formatClock(useInteractionStore.getState().callSeconds), speaker: line.speaker, text: line.text });
    }, 5500);
    const telemetry = window.setInterval(() => {
      const loss = Math.random() < 0.35 ? 1 + Math.random() * 2 : 0.1 + Math.random() * 0.4;
      setTelemetry(Number(loss.toFixed(1)), Math.round(35 + Math.random() * 25));
    }, 3000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(stt);
      window.clearInterval(telemetry);
    };
  }, [call, tickCall, pushStt, setTelemetry]);

  useEffect(() => {
    if (call && packetLossPercent > 4) setDegraded(true);
  }, [call, packetLossPercent, setDegraded]);

  useEffect(() => {
    sttIndex.current = 0;
  }, [call?.id]);

  if (!call) return null;

  function finishCall() {
    setPresence("after_call_work");
    endCall();
    openAcw("Resolved with follow-up", "Customer asked to move the 28 Apr instalment to 05 May. Verified by last four card digits. New date set; confirmation email queued.");
  }

  return (
    <>
      <div className="bg-card/95 border-border fixed inset-x-0 bottom-0 z-40 border-t shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
          <span className="relative shrink-0">
            <b className="bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 grid size-10 place-items-center rounded-full text-xs font-semibold">
              {call.initials}
            </b>
            <i className="bg-brand absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-card" />
          </span>
          <div className="min-w-0 flex-1">
            <b className="block truncate font-semibold">{call.customer}</b>
            <small className="text-muted-foreground">
              {call.queue} · {call.direction} · {formatClock(callSeconds)}
            </small>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                packetLossPercent > 4
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-700"
                  : "border-border bg-muted/50 text-muted-foreground",
              )}
            >
              {packetLossPercent > 4 ? <SignalLow size={12} /> : <Signal size={12} />}
              {(100 - packetLossPercent).toFixed(1)}% quality
            </span>
            <span className="text-muted-foreground inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium">
              <Activity size={12} /> {roundTripTimeMs} ms
            </span>
          </div>
          <div className="flex items-center gap-2">
            {dtmfBuffer && (
              <span className="text-muted-foreground font-mono text-xs">
                DTMF {dtmfBuffer.replace(/./g, "•")}
              </span>
            )}
            <span className="bg-brand/10 text-brand rounded-full px-2.5 py-1 text-xs font-semibold">
              {isOnHold ? "On hold" : isMuted ? "Muted" : "Live"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {(
              [
                { key: "mute", on: isMuted, onClick: toggleMute, title: "Mute", icon: isMuted ? MicOff : Mic, label: "Mute" },
                { key: "hold", on: isOnHold, onClick: toggleHold, title: "Hold", icon: isOnHold ? Pause : Radio, label: "Hold" },
                { key: "transfer", on: false, onClick: () => setTransferOpen(true), title: "Transfer", icon: Users, label: "Transfer" },
                { key: "keypad", on: keypadOpen, onClick: () => setKeypadOpen(!keypadOpen), title: "Keypad", icon: Grid3x3, label: "Keypad" },
              ] as const
            ).map((ctrl) => {
              const Icon = ctrl.icon;
              return (
                <button
                  key={ctrl.key}
                  type="button"
                  title={ctrl.title}
                  onClick={ctrl.onClick}
                  className={cn(
                    "flex min-w-14 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] transition-colors",
                    ctrl.on
                      ? "bg-brand/15 text-brand"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon size={17} />
                  <small>{ctrl.label}</small>
                </button>
              );
            })}
            <button
              type="button"
              title="End call"
              onClick={finishCall}
              className="bg-destructive/10 text-destructive hover:bg-destructive/20 flex min-w-14 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] transition-colors"
            >
              <PhoneOff size={17} />
              <small>End</small>
            </button>
          </div>
        </div>

        {keypadOpen && (
          <div className="border-border mx-auto grid max-w-xs grid-cols-3 gap-2 border-t px-4 py-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((digit) => (
              <Button
                key={digit}
                variant="outline"
                size="sm"
                className="font-mono text-base"
                onClick={() => sendDtmfTone(digit)}
              >
                {digit}
              </Button>
            ))}
          </div>
        )}

        <div className="border-border mx-auto max-w-[1480px] border-t px-4 py-2 md:px-6">
          <p className="text-muted-foreground mb-1.5 flex items-center gap-2 text-xs font-medium">
            Live transcript
            <span className="inline-flex items-center gap-1">
              <ChevronDown size={12} /> Preview only
            </span>
          </p>
          <div className="max-h-20 space-y-1 overflow-y-auto text-sm">
            {sttLines.length === 0 ? (
              <span className="text-muted-foreground">Waiting for speech…</span>
            ) : (
              sttLines.map((line, index) => (
                <p
                  className={cn(
                    "leading-snug",
                    line.speaker.toLowerCase() === "customer"
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                  key={index}
                >
                  <b className="mr-1.5 font-semibold">{line.speaker}</b>
                  {maskPII(line.text)}
                </p>
              ))
            )}
          </div>
        </div>

        {degraded && !degradeDismissed && (
          <div className="border-amber-500/30 bg-amber-500/10 mx-auto flex max-w-[1480px] flex-wrap items-start gap-3 border-t px-4 py-3 md:px-6">
            <SignalLow size={15} className="mt-0.5 shrink-0 text-amber-700" />
            <div className="min-w-0 flex-1">
              <b className="block text-sm font-semibold text-amber-900 dark:text-amber-100">
                Network quality dropped
              </b>
              <small className="text-amber-800/80 dark:text-amber-200/80">
                Packet loss exceeded 4%. Move this call to a more stable device.
              </small>
            </div>
            <div className="flex flex-wrap gap-2">
              {deliveryOptions
                .filter((option) => option.value !== deliveryMode)
                .map((option) => (
                  <Button
                    key={option.value}
                    size="xs"
                    variant="outline"
                    className="border-amber-500/40 bg-background"
                    onClick={() => {
                      setDeliveryMode(option.value);
                      dismissDegrade();
                    }}
                  >
                    Use {option.label}
                  </Button>
                ))}
              <Button size="xs" variant="ghost" onClick={dismissDegrade}>
                Keep current
              </Button>
            </div>
          </div>
        )}
      </div>
      <TransferDialog
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        onComplete={() => {
          setTransferOpen(false);
          finishCall();
        }}
      />
    </>
  );
}
