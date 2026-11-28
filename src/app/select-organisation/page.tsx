"use client";

import { ArrowRight, Building2, Check, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApiError, api, type TokenResponse } from "@/lib/api";
import { initialsFor, landingForRole, roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session";

export default function SelectOrganisationPage() {
  const router = useRouter();
  const principal = useSessionStore((state) => state.principal);
  const organisations = useSessionStore((state) => state.organisations);
  const status = useSessionStore((state) => state.status);
  const restore = useSessionStore((state) => state.restore);
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "unknown") void restore();
  }, [restore, status]);

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [router, status]);

  useEffect(() => {
    if (!principal) return;
    if (organisations.length <= 1) {
      router.replace(landingForRole(principal.role));
      return;
    }
    setSelected((current) => current || principal.organisationId);
  }, [organisations.length, principal, router]);

  async function continueToWorkspace() {
    if (!principal || !selected) return;
    if (selected === principal.organisationId) {
      router.push(landingForRole(principal.role));
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/switch-organisation", {
        method: "POST",
        body: JSON.stringify({ organisation_id: selected }),
      });
      router.push(await completeAuthentication(tokens, "workspace"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not switch workspace.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell backHref="/login" backLabel="Back to sign in">
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <Building2 size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          YOUR WORKSPACES
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Where to?
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          Choose the organisation this session should act in.
        </p>

        <div className="mb-5 space-y-2">
          {organisations.map((org) => (
            <button
              key={org.organisation_id}
              type="button"
              onClick={() => setSelected(org.organisation_id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                selected === org.organisation_id
                  ? "border-brand/50 bg-brand/5"
                  : "border-border hover:bg-accent/50",
              )}
            >
              <span className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-lg text-sm font-bold">
                {initialsFor(org.organisation_name)}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{org.organisation_name}</b>
                <small className="text-muted-foreground text-xs">{roleLabel(org.role)}</small>
              </span>
              {selected === org.organisation_id && (
                <span className="bg-brand text-on-brand grid size-6 place-items-center rounded-full">
                  <Check size={13} />
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="text-muted-foreground mb-5 flex items-start gap-2 rounded-lg border border-border/70 bg-secondary/40 px-3 py-2.5 text-xs">
          <ShieldCheck size={14} className="text-brand mt-0.5 shrink-0" />
          Switching issues a new session bound to that organisation.
        </div>

        {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}

        <Button
          className="h-11 w-full"
          size="lg"
          disabled={!selected || submitting}
          onClick={() => void continueToWorkspace()}
        >
          {submitting ? "Switching…" : "Continue"} <ArrowRight size={16} />
        </Button>
      </Card>
    </AuthShell>
  );
}
