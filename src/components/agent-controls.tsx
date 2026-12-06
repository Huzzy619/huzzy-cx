"use client";

import { requestOfferNotifications } from "@/lib/offer-alert";
import { toast } from "sonner";
import { Check, ChevronDown, Info, Smartphone } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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

/** A device where offers ring for this agent (API `RingSurfaceOut`, MOB-WEB-03). */
type Surface = { id: string; kind: "web" | "mobile"; name: string; push: boolean; current: boolean };
type PresenceRead = { status: string; surfaces?: Surface[] };

/** "iPhone 16 (by notification)" for the other places that ring, never this tab. */
export function otherSurfaces(surfaces: Surface[] | undefined): string[] {
  return (surfaces ?? [])
    .filter((surface) => !surface.current)
    .map((surface) => (surface.kind === "mobile" && surface.push ? `${surface.name} (by notification)` : surface.name));
}

const dots: Record<string, string> = {
  available: "bg-verified",
  busy: "bg-brand",
  away: "bg-degraded",
  after_call_work: "bg-ai",
  offline: "bg-slate-300",
};

/**
 * The one presence control (INT-50). `placement="header"` is the compact form in the console header for
 * desk personas; `placement="page"` (desk page, for personas without a desk profile) shows the explanation.
 */
export function AgentControls({ placement = "page" }: { placement?: "header" | "page" }) {
  const inHeader = placement === "header";
  const [status, setStatus] = useState("offline");
  const [error, setError] = useState("");
  // Owners/admins have no desk profile; once the API says so, stop pinging it.
  const [noProfile, setNoProfile] = useState(false);
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const seen = (read: PresenceRead | undefined) => {
    if (read && Array.isArray(read.surfaces)) setSurfaces(read.surfaces);
  };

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
      void tenantApi<PresenceRead>("/agents/presence/heartbeat", { method: "POST" })
        .then(seen)
        .catch(stopOn);
    };
    beat();
    const timer = window.setInterval(beat, 20000);
    return () => window.clearInterval(timer);
  }, [noProfile]);

  async function choose(next: string) {
    setError("");
    if (next === "available") requestOfferNotifications();
    const previous = status;
    setStatus(next);
    try {
      seen(
        await tenantApi<PresenceRead>("/agents/presence", {
          method: "PUT",
          body: JSON.stringify({ status: next }),
        }),
      );
    } catch (caught) {
      setStatus(previous);
      if (caught instanceof ApiError && /no agent profile/i.test(caught.message)) {
        setNoProfile(true);
        return;
      }
      const message =
        caught instanceof ApiError
          ? caught.message
          : "Could not update your status. Check your connection and try again.";
      if (inHeader) toast.error(message);
      else setError(message);
    }
  }

  const current = options.find((option) => option.value === status) ?? options[4];
  const elsewhere = status === "offline" ? [] : otherSurfaces(surfaces);

  if (inHeader && noProfile) {
    return (
      <Link
        href="/app/settings/team"
        title="Your account has no desk profile, so you can’t take escalations."
        className="text-muted-foreground hover:text-foreground hidden text-xs font-medium lg:inline"
      >
        Not on the desk
      </Link>
    );
  }

  return (
    <div className={cn("flex flex-col items-end gap-1", inHeader && "flex-row items-center")}>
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
          {elsewhere.length ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel data-cy="presence-surfaces" className="text-muted-foreground flex max-w-56 gap-2 text-xs font-normal">
                <Smartphone size={13} className="mt-0.5 shrink-0" aria-hidden />
                <span>Offers also ring on {elsewhere.join(", ")}</span>
              </DropdownMenuLabel>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? <p role="alert" className="max-w-xs text-right text-xs text-critical">{error}</p> : null}
      {noProfile && !inHeader ? (
        <div role="note" className="bg-muted/60 text-muted-foreground flex max-w-sm gap-2 rounded-lg border px-3 py-2 text-xs">
          <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            Your account isn’t set up to take escalated calls yet. Desk access needs an agent profile, which team members with the
            Agent role get automatically.{" "}
            <Link href="/app/settings/team" className="text-brand-text font-medium hover:underline">
              Invite an agent
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}
