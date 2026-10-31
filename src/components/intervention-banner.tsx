"use client";

import { Eye, Headphones, Mic, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useInterventionStore } from "@/stores/intervention";

const modeMeta = {
  monitor: { label: "Monitoring", icon: Eye, verb: "monitoring", tone: "bg-sky-600" },
  whisper: { label: "Whispering", icon: Mic, verb: "whispering to", tone: "bg-violet-600" },
  barge: { label: "Barged in", icon: Headphones, verb: "in the call with", tone: "bg-amber-600" },
  takeover: { label: "Taking over", icon: ShieldCheck, verb: "taking over the call from", tone: "bg-brand" },
} as const;

export function InterventionBanner() {
  const { mode, supervisor, agentName, stop } = useInterventionStore();
  if (!mode) return null;
  const meta = modeMeta[mode];
  const Icon = meta.icon;
  return (
    <div
      className={cn(
        "text-primary-foreground fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-3 px-4 py-2 text-sm shadow-md",
        meta.tone,
      )}
    >
      <Icon size={15} />
      <span>
        <b>{supervisor}</b> is {meta.verb} <b>{agentName || "the agent"}</b>.
      </span>
      <Button
        size="xs"
        variant="secondary"
        className="bg-white/15 text-inherit hover:bg-white/25"
        onClick={stop}
      >
        End {meta.label.toLowerCase()}
      </Button>
    </div>
  );
}
