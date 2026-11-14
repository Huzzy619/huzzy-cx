"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, tenantApi } from "@/lib/api";

type Credits = {
  balance: number;
  message: string;
  lago_linked?: boolean;
  pending_lago_top_up?: boolean;
  dev_grant_allowed?: boolean;
  checkout_url?: string | null;
  payment_reference?: string | null;
  cloud_simulations: {
    enabled: boolean;
    org_flag: boolean;
    platform_enabled: boolean;
    credits_per_text_run: number;
    credits_per_audio_run: number;
  };
};

type BillingStatus = {
  lago_configured: boolean;
  lago_linked: boolean;
  external_customer_id: string | null;
  currency: string;
  balance: number;
  dev_grant_allowed: boolean;
};

export default function BillingPage() {
  const [credits, setCredits] = useState<Credits | null>(null);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [c, s] = await Promise.all([
        tenantApi<Credits>("/billing/credits"),
        tenantApi<BillingStatus>("/billing/status"),
      ]);
      setCredits(c);
      setStatus(s);
      setError("");
    } catch {
      setError("Could not load credit balance.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function topUp(amount: number) {
    setBusy(true);
    try {
      const result = await tenantApi<Credits>("/billing/credits/top-up", {
        method: "POST",
        body: JSON.stringify({
          amount,
          idempotency_key: `console-topup-${amount}-${Date.now()}`,
        }),
      });
      setCredits(result);
      if (result.checkout_url) {
        window.open(result.checkout_url, "_blank", "noopener,noreferrer");
      }
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Top-up failed.");
    } finally {
      setBusy(false);
    }
  }

  async function provision() {
    setBusy(true);
    try {
      setStatus(
        await tenantApi<BillingStatus>("/billing/provision", {
          method: "POST",
          body: JSON.stringify({}),
        }),
      );
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Provision failed.");
    } finally {
      setBusy(false);
    }
  }

  const cloud = credits?.cloud_simulations;
  const lagoLinked = status?.lago_linked ?? credits?.lago_linked;
  const allowGrant = status?.dev_grant_allowed ?? credits?.dev_grant_allowed;

  return (
    <main className="space-y-6">
      <PageHeader title="Billing & usage" description="Credits for Cloud graded simulations." />
      <SettingsNav />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Card>
        <CardHeader>
          <CardTitle>Simulation credits</CardTitle>
          <CardDescription>{credits?.message}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-3xl font-semibold tabular-nums">{credits?.balance ?? "—"}</p>
          <div className="text-muted-foreground space-y-1 text-sm">
            <p>
              Cloud text run: {cloud?.credits_per_text_run ?? 25} credits · audio:{" "}
              {cloud?.credits_per_audio_run ?? 80} credits
            </p>
            <p>
              Platform Cloud sims: {cloud?.platform_enabled ? "on" : "off"} · Workspace flag:{" "}
              {cloud?.org_flag ? "on" : "off"}
            </p>
            <p>
              Lago: {status?.lago_configured ? "configured" : "not configured"}
              {lagoLinked ? ` · linked (${status?.currency ?? "NGN"})` : " · not linked"}
            </p>
            <p>Interactive Kora test calls and chat tests do not use credits.</p>
            {credits?.pending_lago_top_up ? (
              <p>
                Top-up submitted —{" "}
                {credits.checkout_url
                  ? "complete Paystack checkout; credits apply after confirmation."
                  : "credits apply after Lago payment confirmation."}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {lagoLinked ? (
              <>
                <Button disabled={busy} onClick={() => void topUp(100)}>
                  Top up 100
                </Button>
                <Button disabled={busy} variant="outline" onClick={() => void topUp(500)}>
                  Top up 500
                </Button>
              </>
            ) : (
              <Button disabled={busy} onClick={() => void provision()}>
                Link Lago billing
              </Button>
            )}
            {allowGrant && !lagoLinked ? (
              <>
                <Button disabled={busy} variant="outline" onClick={() => void topUp(100)}>
                  Grant 100 (dev)
                </Button>
                <Button disabled={busy} variant="outline" onClick={() => void topUp(500)}>
                  Grant 500 (dev)
                </Button>
              </>
            ) : null}
            <Button disabled={busy} variant="ghost" onClick={() => void load()}>
              Refresh
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            {lagoLinked
              ? "Top-ups go through self-hosted Lago (Paystack NGN / Stripe USD)."
              : allowGrant
                ? "Dev grants only until Lago is linked. See huzzy-cx-api/deploy/lago/README.md."
                : "Provision Lago billing to enable paid top-ups."}
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
