"use client";

import { Check, ChevronDown, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiError, tenantApi } from "@/lib/api";
import { cn } from "@/lib/utils";

const options = [
  { value: "available", label: "Available" },
  { value: "busy", label: "Busy" },
  { value: "away", label: "Away" },
  { value: "after_call_work", label: "After call" },
  { value: "offline", label: "Offline" },
] as const;

const dots: Record<string, string> = {
  available: "bg-emerald-500",
  busy: "bg-brand",
  away: "bg-amber-500",
  after_call_work: "bg-violet-500",
  offline: "bg-slate-300",
};

export function AgentControls() {
  const [status, setStatus] = useState("offline");
  const [error, setError] = useState("");
  // Owners/admins have no desk profile; once the API says so, stop pinging it.
  const [noProfile, setNoProfile] = useState(false);

  useEffect(() => {
    if (noProfile) return;
    const stopOn = (caught: unknown) => {
      if (caught instanceof ApiError && [403, 404].includes(caught.status)) setNoProfile(true);
    };
    const beat = () => {
      void tenantApi("/workspace/presence", {
        method: "POST",
        body: JSON.stringify({ ttl_seconds: 30 }),
      }).catch(stopOn);
      void tenantApi("/agents/presence/heartbeat", { method: "POST" }).catch(stopOn);
    };
    beat();
    const timer = window.setInterval(beat, 20000);
    return () => window.clearInterval(timer);
  }, [noProfile]);

  async function choose(next: string) {
    setError("");
    const previous = status;
    setStatus(next);
    try {
      await tenantApi("/agents/presence", {
        method: "PUT",
        body: JSON.stringify({ status: next }),
      });
    } catch (caught) {
      setStatus(previous);
      if (caught instanceof ApiError && /no agent profile/i.test(caught.message)) {
        setNoProfile(true);
        return;
      }
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not update your status. Check your connection and try again.",
      );
    }
  }

  const current = options.find((option) => option.value === status) ?? options[4];

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button data-cy="presence-select" variant="outline" size="sm" aria-label={`Your status: ${options.find((o) => o.value === status)?.label ?? "Offline"}`}>
            <i className={cn("size-2 rounded-full", dots[status])} />
            {current.label}
            <ChevronDown size={13} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {options.map((option) => (
            <DropdownMenuItem key={option.value} onClick={() => void choose(option.value)}>
              <i className={cn("size-2 rounded-full", dots[option.value])} />
              {option.label}
              {status === option.value ? <Check size={13} /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? <p role="alert" className="max-w-xs text-right text-xs text-red-600">{error}</p> : null}
      {noProfile ? (
        <div role="note" className="bg-muted/60 text-muted-foreground flex max-w-sm gap-2 rounded-lg border px-3 py-2 text-xs">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            Your account isn’t set up to take escalated calls yet. Desk access needs an agent profile, which team members with the
            Agent role get automatically.{" "}
            <Link href="/app/settings/team" className="text-brand font-medium hover:underline">
              Invite an agent
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}
