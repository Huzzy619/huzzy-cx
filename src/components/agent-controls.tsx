"use client";

import { Check, ChevronDown } from "lucide-react";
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

  useEffect(() => {
    const beat = () => {
      void tenantApi("/workspace/presence", {
        method: "POST",
        body: JSON.stringify({ ttl_seconds: 30 }),
      }).catch(() => null);
      void tenantApi("/agents/presence/heartbeat", { method: "POST" }).catch(() => null);
    };
    beat();
    const timer = window.setInterval(beat, 20000);
    return () => window.clearInterval(timer);
  }, []);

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
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not update presence. Ask an admin to enable your agent profile.",
      );
    }
  }

  const current = options.find((option) => option.value === status) ?? options[4];

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label="Presence">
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
      {error ? <p className="max-w-xs text-right text-[11px] text-red-600">{error}</p> : null}
    </div>
  );
}
