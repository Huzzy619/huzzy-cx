"use client";

import { Check, ChevronDown, Phone } from "lucide-react";
import { offerCustomer } from "@/lib/workspace-data";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useInteractionStore } from "@/stores/interaction";
import { usePresenceStore } from "@/stores/presence";
import type { PresenceState } from "@/stores/presence";

const presenceOptions: { value: PresenceState; label: string; detail: string }[] = [
  { value: "available", label: "Available", detail: "Ready for interactions" },
  { value: "break", label: "On break", detail: "Paused, not offered work" },
  { value: "away", label: "Away", detail: "Temporarily away" },
  { value: "offline", label: "Offline", detail: "Not accepting interactions" },
];

const presenceDot: Record<string, string> = {
  available: "bg-emerald-500",
  break: "bg-amber-500",
  away: "bg-slate-400",
  offline: "bg-slate-300",
  busy: "bg-brand",
  ringing: "bg-brand animate-pulse",
  after_call_work: "bg-violet-500",
};

export function AgentControls() {
  const { state, setPresence } = usePresenceStore();
  const ringOffer = useInteractionStore((s) => s.ringOffer);
  const current = presenceOptions.find((option) => option.value === state) ?? presenceOptions[0];
  const onCall = state === "busy" || state === "ringing";
  const canOffer = state === "available";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label="Presence">
            <i className={cn("size-2 rounded-full", presenceDot[state] ?? "bg-slate-400")} />
            {current.label}
            <ChevronDown size={13} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {presenceOptions.map((option) => (
            <DropdownMenuItem
              key={option.value}
              className="flex items-start gap-2 py-2"
              onClick={() => setPresence(option.value)}
            >
              <i className={cn("mt-1.5 size-2 shrink-0 rounded-full", presenceDot[option.value])} />
              <span className="min-w-0 flex-1">
                <b className="block text-sm font-medium">{option.label}</b>
                <small className="text-muted-foreground">{option.detail}</small>
              </span>
              {state === option.value && <Check size={13} className="text-brand mt-1" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        variant="brand"
        size="sm"
        disabled={!canOffer}
        onClick={() => {
          setPresence("ringing");
          ringOffer({
            id: "offer-1",
            queue: "Payment support",
            customer: offerCustomer.customer,
            initials: offerCustomer.initials,
            waitedSeconds: 18,
          });
        }}
        title={onCall ? "Finish the current call first" : undefined}
      >
        <Phone size={14} /> Simulate offer
      </Button>
    </div>
  );
}
