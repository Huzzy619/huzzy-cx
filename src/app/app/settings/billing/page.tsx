"use client";

import { ArrowDownLeft, ArrowUpRight, Check, Coins, CreditCard, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { ListShell } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, api, tenantApi, tenantPage } from "@/lib/api";
import { BillingPlan, formatBillingAmount } from "@/lib/billing";
import { humanize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session";

type Credits = {
  balance: number;
  message: string;
  lago_configured?: boolean;
  lago_linked?: boolean;
  pending_lago_top_up?: boolean;
  checkout_url?: string | null;
  payment_reference?: string | null;
  top_up_credits?: number | null;
  top_up_amount_cents?: number | null;
  top_up_currency?: string | null;
  cloud_simulations: {
    enabled: boolean;
    org_flag: boolean;
    platform_enabled: boolean;
    credits_per_text_run: number;
    credits_per_audio_run: number;
  };
  whatsapp_voice?: {
    enabled: boolean;
    org_flag: boolean;
    platform_enabled: boolean;
    credits_per_call: number;
  } | null;
};

type BillingStatus = {
  lago_configured: boolean;
  lago_linked: boolean;
  external_customer_id: string | null;
  currency: string;
  balance: number;
};

type PaymentStatus = {
  reference: string;
  status: "created" | "pending" | "succeeded" | "failed";
  amount_cents: number;
  currency: string;
  purpose: string;
  top_up_credits: number | null;
};

type TopUpQuote = {
  credits: number;
  amountCents: number;
  currency: string;
  checkoutUrl: string;
};

type Subscription = {
  plan_code: string;
  plan_name: string;
  tier: string;
  interval: string;
  status: string;
  currency: string;
  current_period_ends_at: string | null;
  seat_count: number;
  max_seats: number | null;
  entitlements: Record<string, boolean | number>;
  features: string[];
  cancel_at_period_end: boolean;
  pending_change: {
    plan_code: string;
    plan_name: string;
    effective_at: string | null;
    status: string;
  } | null;
  checkout_url: string | null;
  payment_reference: string | null;
};

type CreditLedgerEntry = {
  id: string;
  delta: number;
  balance_after: number;
  reason: string;
  reason_label: string;
  direction: "credit" | "debit" | "neutral";
  ref_type: string;
  ref_id: string;
  created_at: string;
  metadata: Record<string, unknown>;
};

type LedgerDirectionFilter = "all" | "credit" | "debit";

const TOP_UP_PRESETS = [100, 500, 1000, 2500] as const;
const MIN_TOP_UP = 1;
const MAX_TOP_UP = 1_000_000;

function formatLedgerDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDelta(delta: number) {
  const formatted = Math.abs(delta).toLocaleString();
  if (delta > 0) return `+${formatted}`;
  if (delta < 0) return `−${formatted}`;
  return formatted;
}

function topUpStorageKey(amount: number) {
  return `kora.billing.topup.${amount}`;
}

function planChangeStorageKey(planCode: string) {
  return `kora.billing.plan-change.${planCode}`;
}

function getPlanChangeIdempotencyKey(planCode: string) {
  const storageKey = planChangeStorageKey(planCode);
  const existing = window.sessionStorage.getItem(storageKey);
  if (existing) return existing;
  const key = `console-plan-${crypto.randomUUID()}`;
  window.sessionStorage.setItem(storageKey, key);
  return key;
}

function getTopUpIdempotencyKey(amount: number) {
  const storageKey = topUpStorageKey(amount);
  const existing = window.sessionStorage.getItem(storageKey);
  if (existing) return existing;
  const key = `console-topup-${amount}-${crypto.randomUUID()}`;
  window.sessionStorage.setItem(storageKey, key);
  return key;
}

export default function BillingPage() {
  const role = useSessionStore((state) => state.principal?.role);
  const canTopUp = role === "owner" || role === "finance";
  const canManagePlan = canTopUp;
  const [credits, setCredits] = useState<Credits | null>(null);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [error, setError] = useState("");
  const [subscriptionError, setSubscriptionError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<TopUpQuote | null>(null);
  const [selectedPlanCode, setSelectedPlanCode] = useState("");
  const [planInterval, setPlanInterval] = useState<"monthly" | "yearly">("monthly");
  const [planError, setPlanError] = useState("");
  const [planNotice, setPlanNotice] = useState("");
  const [planBusy, setPlanBusy] = useState(false);
  const [topUpMode, setTopUpMode] = useState<"preset" | "custom">("preset");
  const [presetAmount, setPresetAmount] = useState<number>(500);
  const [customAmount, setCustomAmount] = useState("750");
  const [ledger, setLedger] = useState<CreditLedgerEntry[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(true);
  const [ledgerError, setLedgerError] = useState("");
  const [ledgerDirection, setLedgerDirection] = useState<LedgerDirectionFilter>("all");

  async function loadLedger(direction: LedgerDirectionFilter = ledgerDirection) {
    setLedgerLoading(true);
    try {
      const query = direction === "all" ? "" : `?direction=${direction}`;
      const entries = await tenantPage<CreditLedgerEntry>(`/billing/credits/ledger${query}`);
      setLedger(entries);
      setLedgerError("");
    } catch (caught: unknown) {
      setLedgerError(
        caught instanceof ApiError
          ? caught.message
          : "Could not load credit usage log.",
      );
    } finally {
      setLedgerLoading(false);
    }
  }

  async function load() {
    const walletRequest = Promise.all([
      tenantApi<Credits>("/billing/credits"),
      tenantApi<BillingStatus>("/billing/status"),
    ])
      .then(([c, s]) => {
        setCredits(c);
        setStatus(s);
        setError("");
      })
      .catch((caught: unknown) => {
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Could not load credit balance.",
        );
      });
    const subscriptionRequest = tenantApi<Subscription>("/billing/subscription")
      .then((currentSubscription) => {
        setSubscription(currentSubscription);
        setSubscriptionError("");
        if (currentSubscription.interval === "yearly" || currentSubscription.interval === "monthly") {
          setPlanInterval(currentSubscription.interval);
        }
        setSelectedPlanCode((current) => current || currentSubscription.plan_code);
      })
      .catch((caught: unknown) => {
        setSubscriptionError(
          caught instanceof ApiError
            ? caught.message
            : "Could not load subscription details.",
        );
      });
    await Promise.all([walletRequest, subscriptionRequest, loadLedger()]);
  }

  useEffect(() => {
    api<BillingPlan[]>("/api/v1/plans")
      .then((catalog) => {
        setPlans(catalog);
        setCatalogError("");
      })
      .catch((caught) => {
        setCatalogError(
          caught instanceof ApiError
            ? caught.message
            : "Plan prices are temporarily unavailable.",
        );
      });
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "return") {
      const reference = params.get("reference");
      if (reference) {
        setNotice("Checking payment status…");
        void tenantApi<PaymentStatus>(
          `/billing/payments/${encodeURIComponent(reference)}`,
        )
          .then((payment) => {
            if (payment.status === "succeeded") {
              setNotice(
                payment.purpose === "invoice"
                  ? "Subscription payment confirmed. The plan update is being reconciled."
                  : "Payment confirmed. Your credit balance has been updated.",
              );
              if (payment.top_up_credits) {
                window.sessionStorage.removeItem(
                  topUpStorageKey(payment.top_up_credits),
                );
              }
              void load();
            } else if (payment.status === "failed") {
              setNotice("Paystack did not confirm this payment. You can try again.");
              if (payment.top_up_credits) {
                window.sessionStorage.removeItem(
                  topUpStorageKey(payment.top_up_credits),
                );
              }
            } else {
              setNotice(
                "Payment is still processing. Credits are added only after confirmation.",
              );
            }
          })
          .catch(() => {
            setNotice("Could not verify the payment yet. Refresh shortly.");
          });
      } else {
        setNotice("Returned from checkout. Refresh billing to confirm payment status.");
      }
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolvedTopUpAmount = useMemo(() => {
    if (topUpMode === "preset") return presetAmount;
    const parsed = Number(customAmount);
    return Number.isInteger(parsed) ? parsed : NaN;
  }, [topUpMode, presetAmount, customAmount]);

  const topUpValid =
    Number.isInteger(resolvedTopUpAmount) &&
    resolvedTopUpAmount >= MIN_TOP_UP &&
    resolvedTopUpAmount <= MAX_TOP_UP;

  async function topUp(amount: number) {
    setBusy(true);
    setError("");
    setNotice("");
    setQuote(null);
    try {
      const result = await tenantApi<Credits>("/billing/credits/top-up", {
        method: "POST",
        body: JSON.stringify({
          amount,
          idempotency_key: getTopUpIdempotencyKey(amount),
        }),
      });
      setCredits(result);
      if (result.checkout_url) {
        window.location.assign(result.checkout_url);
        return;
      }
      if (result.message) {
        setNotice(result.message);
      }
      if (!result.pending_lago_top_up) await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Top-up failed.");
    } finally {
      setBusy(false);
    }
  }

  async function changePlan() {
    if (!selectedPlanCode) return;
    setPlanBusy(true);
    setPlanError("");
    setPlanNotice("");
    try {
      const result = await tenantApi<Subscription>("/billing/subscription/change", {
        method: "POST",
        body: JSON.stringify({
          plan_code: selectedPlanCode,
          idempotency_key: getPlanChangeIdempotencyKey(selectedPlanCode),
        }),
      });
      setSubscription(result);
      window.sessionStorage.removeItem(planChangeStorageKey(selectedPlanCode));
      if (result.checkout_url) {
        window.location.assign(result.checkout_url);
        return;
      }
      setPlanNotice(
        result.pending_change?.status === "scheduled"
          ? "Your plan change is scheduled for the next renewal date."
          : result.pending_change?.status === "awaiting_payment"
            ? "Payment checkout is still preparing. Use Refresh, then continue when Paystack is ready."
            : result.pending_change
              ? "Your plan change is pending payment confirmation."
              : "Your plan details are up to date.",
      );
    } catch (caught) {
      setPlanError(
        caught instanceof ApiError ? caught.message : "Could not change the plan.",
      );
    } finally {
      setPlanBusy(false);
    }
  }

  const [cancelOpen, setCancelOpen] = useState(false);

  async function cancelPlan() {
    setCancelOpen(false);
    setPlanBusy(true);
    setPlanError("");
    setPlanNotice("");
    try {
      const result = await tenantApi<Subscription>("/billing/subscription/cancel", {
        method: "POST",
      });
      setSubscription(result);
      setPlanNotice("Cancellation is scheduled for the end of the current period.");
    } catch (caught) {
      setPlanError(
        caught instanceof ApiError ? caught.message : "Could not schedule cancellation.",
      );
    } finally {
      setPlanBusy(false);
    }
  }

  async function keepPlan() {
    setPlanBusy(true);
    setPlanError("");
    setPlanNotice("");
    try {
      const result = await tenantApi<Subscription>("/billing/subscription/keep", {
        method: "POST",
      });
      setSubscription(result);
      setPlanNotice("Your subscription will continue as planned.");
    } catch (caught) {
      setPlanError(
        caught instanceof ApiError ? caught.message : "Could not keep the subscription.",
      );
    } finally {
      setPlanBusy(false);
    }
  }

  const cloud = credits?.cloud_simulations;
  const whatsappVoice = credits?.whatsapp_voice;
  const paymentsEnabled = status?.lago_configured ?? credits?.lago_configured ?? false;
  const lagoLinked = status?.lago_linked ?? credits?.lago_linked ?? false;
  const formatMoney = (amountCents: number, currency: string) =>
    formatBillingAmount(amountCents, currency);
  const selectedPlan = plans.find((plan) => plan.code === selectedPlanCode);
  const currentPlan = plans.find((plan) => plan.code === subscription?.plan_code);
  const visiblePlans = plans
    .filter((plan) => plan.interval === planInterval)
    .sort((a, b) => a.rank - b.rank);

  return (
    <main className="space-y-6">
      <PageHeader
        title="Billing & usage"
        eyebrow="Settings"
        description="Manage your subscription and prepaid simulation credits."
      />

      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900"
        >
          {notice}
        </p>
      ) : null}

      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Plan & subscription</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Workspace access and seat charges are separate from prepaid usage credits.
            </p>
          </div>
          {subscription ? (
            <Badge variant="outline">
              {subscription.status === "not_subscribed" ? "Free plan" : humanize(subscription.status)}
            </Badge>
          ) : null}
        </div>

        <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-muted-foreground text-xs">Current plan</p>
            <p className="mt-1 font-semibold">{subscription?.plan_name ?? "—"}</p>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {subscription?.tier !== "free" ? subscription?.interval : "no charge"}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-muted-foreground text-xs">Active seats</p>
            <p className="mt-1 font-semibold">
              {subscription
                ? `${subscription.seat_count}${
                    subscription.max_seats === null ? "" : ` / ${subscription.max_seats}`
                  }`
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-muted-foreground text-xs">Period ends</p>
            <p className="mt-1 font-semibold">
              {subscription?.current_period_ends_at
                ? new Date(subscription.current_period_ends_at).toLocaleDateString()
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3">
            <p className="text-muted-foreground text-xs">Current charges</p>
            <p className="mt-1 text-sm font-semibold leading-snug">
              {currentPlan
                ? `${formatMoney(currentPlan.workspace_amount_cents, currentPlan.currency)} workspace + ${formatMoney(currentPlan.seat_amount_cents, currentPlan.currency)}/seat`
                : subscription?.tier === "free"
                  ? "No subscription charge"
                  : "—"}
            </p>
          </div>
        </div>

        {subscription?.pending_change ? (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            <p className="font-semibold">
              {subscription.pending_change.plan_name} · {subscription.pending_change.status}
            </p>
            <p className="mt-1">
              {subscription.pending_change.effective_at
                ? `Effective ${new Date(subscription.pending_change.effective_at).toLocaleDateString()}.`
                : "Waiting for billing confirmation."}
            </p>
          </div>
        ) : null}

        {subscription?.cancel_at_period_end ? (
          <p
            role="status"
            className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
          >
            Cancellation is scheduled for the end of the current billing period.
          </p>
        ) : null}

        {planError ? <p role="alert" className="mt-4 text-sm text-red-600">{planError}</p> : null}
        {subscriptionError ? (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {subscriptionError}
          </p>
        ) : null}
        {planNotice ? <p role="status" className="mt-4 text-sm text-green-700">{planNotice}</p> : null}
        {catalogError ? <p role="alert" className="mt-4 text-sm text-red-600">{catalogError}</p> : null}

        {subscription?.checkout_url ? (
          <div className="mt-4 rounded-xl border bg-muted/40 p-4 text-sm">
            <p className="font-semibold">Payment is required to activate this plan.</p>
            <p className="text-muted-foreground mt-1">
              Your existing plan and entitlements stay active until payment is confirmed.
            </p>
            <Button
              variant="brand"
              className="mt-3"
              onClick={() => {
                if (subscription.checkout_url) {
                  window.location.assign(subscription.checkout_url);
                }
              }}
            >
              Continue to Paystack
            </Button>
          </div>
        ) : subscription?.pending_change?.status === "awaiting_payment" ? (
          <p className="text-muted-foreground mt-4 text-sm">
            The invoice is being prepared. Refresh billing details shortly to continue checkout.
          </p>
        ) : null}

        {canManagePlan && subscription && !subscription.pending_change && !catalogError ? (
          <div className="mt-6 space-y-4 border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Choose a plan</p>
                <p className="text-muted-foreground text-xs">
                  Upgrades need payment confirmation. Downgrades take effect at period end.
                </p>
              </div>
              <div className="inline-flex rounded-xl border bg-muted/40 p-1">
                {(["monthly", "yearly"] as const).map((interval) => (
                  <button
                    key={interval}
                    type="button"
                    onClick={() => setPlanInterval(interval)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium capitalize",
                      planInterval === interval
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {interval}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visiblePlans.map((plan) => {
                const isCurrent = plan.code === subscription.plan_code;
                const isSelected = plan.code === selectedPlanCode;
                return (
                  <button
                    key={plan.code}
                    type="button"
                    disabled={planBusy}
                    onClick={() => setSelectedPlanCode(plan.code)}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-colors",
                      isSelected
                        ? "border-brand/50 bg-brand/5 ring-brand/20 ring-2"
                        : "hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{plan.name}</p>
                        <p className="text-muted-foreground mt-0.5 text-xs capitalize">
                          {plan.interval}
                        </p>
                      </div>
                      {isCurrent ? <Badge variant="secondary">Current</Badge> : null}
                      {isSelected && !isCurrent ? (
                        <span className="bg-brand text-primary grid size-6 place-items-center rounded-full">
                          <Check size={14} />
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-3 text-2xl font-semibold tracking-tight">
                      {formatMoney(plan.workspace_amount_cents, plan.currency)}
                      <span className="text-muted-foreground ml-1 text-sm font-normal">
                        /{plan.interval === "yearly" ? "year" : "month"}
                      </span>
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      + {formatMoney(plan.seat_amount_cents, plan.currency)} per active seat / month
                      {plan.seat_billed_monthly ? " (billed monthly)" : ""}
                    </p>
                    <ul className="mt-4 space-y-1.5">
                      {plan.features.slice(0, 4).map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-sm">
                          <Check size={14} className="text-brand mt-0.5 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {selectedPlan && selectedPlan.code !== subscription.plan_code ? (
              <div className="bg-muted/40 rounded-xl border p-3 text-sm">
                <p className="font-medium">
                  Switching to {selectedPlan.name} ({selectedPlan.interval})
                </p>
                <p className="text-muted-foreground mt-1">
                  Workspace {formatMoney(selectedPlan.workspace_amount_cents, selectedPlan.currency)}{" "}
                  · seats {formatMoney(selectedPlan.seat_amount_cents, selectedPlan.currency)} ×{" "}
                  {subscription.seat_count} active
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                variant="brand"
                disabled={
                  planBusy ||
                  !selectedPlanCode ||
                  selectedPlanCode === subscription.plan_code ||
                  Boolean(subscription.pending_change)
                }
                onClick={() => void changePlan()}
              >
                {planBusy ? "Updating…" : "Change plan"}
              </Button>
              {plans.some((plan) => plan.code === subscription.plan_code) ? (
                subscription.cancel_at_period_end ? (
                  <Button disabled={planBusy} variant="outline" onClick={() => void keepPlan()}>
                    Keep subscription
                  </Button>
                ) : (
                  <Button
                    disabled={planBusy || Boolean(subscription.pending_change)}
                    variant="outline"
                    onClick={() => setCancelOpen(true)}
                  >
                    Cancel at period end
                  </Button>
                )
              ) : null}
              <Button disabled={planBusy} variant="ghost" onClick={() => void load()}>
                Refresh
              </Button>
            </div>
          </div>
        ) : !canManagePlan ? (
          <p className="text-muted-foreground mt-4 text-sm">
            Only an Owner or Finance approver can change a subscription.
          </p>
        ) : canManagePlan && !subscription ? (
          <p className="text-muted-foreground mt-4 text-sm">
            Subscription details must load before you can change the plan.
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Simulation credits</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {credits?.message || "Prepaid credits for Cloud graded simulations."}
            </p>
          </div>
          <span className="bg-muted text-muted-foreground grid size-10 place-items-center rounded-xl">
            <Coins size={18} />
          </span>
        </div>

        <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums">
          {credits?.balance ?? "—"}
          <span className="text-muted-foreground ml-2 text-base font-normal">credits</span>
        </p>

        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border p-3">
            <p className="text-muted-foreground text-xs">Cloud text / audio</p>
            <p className="mt-1 font-medium">
              {cloud?.credits_per_text_run ?? "—"} / {cloud?.credits_per_audio_run ?? "—"} credits
            </p>
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-muted-foreground text-xs">WhatsApp Voice</p>
            <p className="mt-1 font-medium">
              {whatsappVoice
                ? whatsappVoice.enabled
                  ? `${whatsappVoice.credits_per_call} credits per call`
                  : "Not enabled"
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-muted-foreground text-xs">Billing account</p>
            <p className="mt-1 font-medium">
              {!status && !credits
                ? "—"
                : lagoLinked
                  ? `Ready (${status?.currency ?? "—"})`
                  : "Being set up"}
            </p>
          </div>
        </div>

        <p className="text-muted-foreground mt-3 text-sm">
          Interactive Kora test calls and chat tests do not use credits. Platform Cloud sims:{" "}
          {cloud ? (cloud.platform_enabled ? "on" : "off") : "—"} · Workspace flag:{" "}
          {cloud ? (cloud.org_flag ? "on" : "off") : "—"}.
        </p>

        {credits?.pending_lago_top_up ? (
          <p className="mt-3 text-sm">
            Top-up submitted —{" "}
            {credits.checkout_url
              ? "complete Paystack checkout; credits apply after confirmation."
              : "credits apply after payment confirmation."}
          </p>
        ) : null}

        {quote ? (
          <div
            role="status"
            className="mt-5 rounded-xl border bg-muted/40 p-4 text-sm"
            aria-live="polite"
          >
            <p className="font-semibold">
              {quote.credits} credits · {formatMoney(quote.amountCents, quote.currency)}
            </p>
            <p className="text-muted-foreground mt-1">
              You will not be charged until you complete Paystack checkout.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="brand" onClick={() => window.location.assign(quote.checkoutUrl)}>
                Continue to Paystack
              </Button>
              <Button variant="outline" onClick={() => setQuote(null)}>
                Not now
              </Button>
            </div>
          </div>
        ) : null}

        <div className="mt-6 space-y-4 border-t pt-5">
          <div>
            <p className="text-sm font-medium">Top up credits</p>
            <p className="text-muted-foreground text-xs">
              Pick a preset or enter any amount from {MIN_TOP_UP.toLocaleString()} to{" "}
              {MAX_TOP_UP.toLocaleString()} credits.
            </p>
          </div>

          {!canTopUp ? (
            <p className="text-muted-foreground text-sm">
              Only an Owner or Finance approver can start a top-up.
            </p>
          ) : !paymentsEnabled ? (
            <p className="text-muted-foreground text-sm">
              Payments aren&apos;t enabled for this workspace yet. Contact support and we&apos;ll
              turn them on.
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {TOP_UP_PRESETS.map((amount) => {
                  const selected = topUpMode === "preset" && presetAmount === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      data-cy={`topup-preset-${amount}`}
                      disabled={busy}
                      onClick={() => {
                        setTopUpMode("preset");
                        setPresetAmount(amount);
                      }}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-colors",
                        selected
                          ? "border-brand/50 bg-brand/5 ring-brand/20 ring-2"
                          : "hover:bg-muted/40",
                      )}
                    >
                      <span className="bg-muted text-muted-foreground grid size-9 place-items-center rounded-xl">
                        <Sparkles size={16} />
                      </span>
                      <p className="mt-3 text-2xl font-semibold tabular-nums">
                        {amount.toLocaleString()}
                      </p>
                      <p className="text-muted-foreground text-sm">credits</p>
                    </button>
                  );
                })}
              </div>

              <div
                className={cn(
                  "w-full rounded-2xl border p-4 transition-colors",
                  topUpMode === "custom"
                    ? "border-brand/50 bg-brand/5 ring-brand/20 ring-2"
                    : "hover:bg-muted/40",
                )}
              >
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setTopUpMode("custom")}
                    className="flex items-center gap-2 text-left"
                  >
                    <span className="bg-muted text-muted-foreground grid size-9 place-items-center rounded-xl">
                      <CreditCard size={16} />
                    </span>
                    <span>
                      <span className="block font-semibold">Custom amount</span>
                      <span className="text-muted-foreground block text-sm">
                        Enter exactly how many credits you need.
                      </span>
                    </span>
                  </button>
                  <div className="w-full max-w-xs space-y-1.5">
                    <Label htmlFor="custom-topup">Credits</Label>
                    <Input
                      id="custom-topup"
                      type="number"
                      min={MIN_TOP_UP}
                      max={MAX_TOP_UP}
                      inputMode="numeric"
                      value={customAmount}
                      onFocus={() => setTopUpMode("custom")}
                      onChange={(event) => {
                        setTopUpMode("custom");
                        setCustomAmount(event.target.value);
                      }}
                      placeholder="e.g. 750"
                    />
                  </div>
                </div>
              </div>

              {!topUpValid && topUpMode === "custom" && customAmount.trim() ? (
                <p role="alert" className="text-sm text-red-600">
                  Enter a whole number between {MIN_TOP_UP.toLocaleString()} and{" "}
                  {MAX_TOP_UP.toLocaleString()}.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  data-cy="topup-submit"
                  variant="brand"
                  disabled={busy || !topUpValid}
                  onClick={() => void topUp(resolvedTopUpAmount)}
                >
                  {busy
                    ? "Preparing checkout…"
                    : `Top up ${topUpValid ? resolvedTopUpAmount.toLocaleString() : "—"} credits`}
                </Button>
                <Button disabled={busy} variant="ghost" onClick={() => void load()}>
                  Refresh balance
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                Top-ups are paid through Paystack. Credits are added as soon as the payment is
                confirmed.
              </p>
            </>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Credit usage log</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Top-ups, holds, settlements, and releases that change your prepaid balance.
            </p>
          </div>
        </div>
        <ListShell
          rows={ledger}
          loading={ledgerLoading}
          error={ledgerError}
          searchPlaceholder="Search activity…"
          emptyTitle="No credit activity yet"
          emptyDescription="Top-ups and simulation usage will appear here with the running balance."
          toolbar={
            <Select
              value={ledgerDirection}
              onValueChange={(value) => {
                const next = value as LedgerDirectionFilter;
                setLedgerDirection(next);
                void loadLedger(next);
              }}
            >
              <SelectTrigger className="w-[180px]" aria-label="Filter by direction">
                <SelectValue placeholder="All activity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All activity</SelectItem>
                <SelectItem value="credit">Credits in</SelectItem>
                <SelectItem value="debit">Credits out</SelectItem>
              </SelectContent>
            </Select>
          }
          columns={[
            {
              key: "when",
              header: "When",
              sticky: true,
              searchValue: (row) => formatLedgerDate(row.created_at),
              cell: (row) => (
                <span className="text-muted-foreground whitespace-nowrap text-sm">
                  {formatLedgerDate(row.created_at)}
                </span>
              ),
            },
            {
              key: "activity",
              header: "Activity",
              searchValue: (row) => `${row.reason_label} ${row.reason} ${row.ref_type} ${row.ref_id}`,
              cell: (row) => (
                <div className="min-w-0">
                  <p className="font-medium">{row.reason_label}</p>
                  {row.ref_type || row.ref_id ? (
                    <p className="text-muted-foreground truncate text-xs">
                      {[row.ref_type, row.ref_id].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                </div>
              ),
            },
            {
              key: "direction",
              header: "Type",
              searchValue: (row) => row.direction,
              cell: (row) => (
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1 capitalize",
                    row.direction === "credit" && "border-emerald-200 text-emerald-700",
                    row.direction === "debit" && "border-rose-200 text-rose-700",
                  )}
                >
                  {row.direction === "credit" ? (
                    <ArrowDownLeft size={12} />
                  ) : row.direction === "debit" ? (
                    <ArrowUpRight size={12} />
                  ) : null}
                  {row.direction === "credit"
                    ? "In"
                    : row.direction === "debit"
                      ? "Out"
                      : "—"}
                </Badge>
              ),
            },
            {
              key: "delta",
              header: "Change",
              className: "text-right",
              searchValue: (row) => String(row.delta),
              cell: (row) => (
                <span
                  className={cn(
                    "font-medium tabular-nums",
                    row.delta > 0 && "text-emerald-700",
                    row.delta < 0 && "text-rose-700",
                  )}
                >
                  {formatDelta(row.delta)}
                </span>
              ),
            },
            {
              key: "balance",
              header: "Balance after",
              className: "text-right",
              searchValue: (row) => String(row.balance_after),
              cell: (row) => (
                <span className="tabular-nums">{row.balance_after.toLocaleString()}</span>
              ),
            },
          ]}
        />
      </section>
      <ActionDialog
        open={cancelOpen}
        title="Cancel your subscription?"
        description={
          subscription?.current_period_ends_at
            ? `Your plan stays active until ${new Date(subscription.current_period_ends_at).toLocaleDateString()}, then your workspace moves to the Free plan.`
            : "Your plan stays active until the end of the current billing period, then moves to the Free plan."
        }
        consequence="After that date you lose paid seats and any Business-only features (such as API keys and webhooks). You can resubscribe at any time."
        confirmLabel="Cancel at period end"
        destructive
        onClose={() => setCancelOpen(false)}
        onConfirm={() => void cancelPlan()}
      />
    </main>
  );
}
