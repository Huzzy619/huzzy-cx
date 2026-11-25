"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CreditCard,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { BillingPlan, formatBillingAmount } from "@/lib/billing";
import { cn } from "@/lib/utils";

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    api<BillingPlan[]>("/api/v1/plans")
      .then(setPlans)
      .catch(() => setCatalogError("Plan prices are temporarily unavailable."));
  }, []);

  const formatMoney = (cents: number, currency: string) =>
    formatBillingAmount(cents, currency);
  const tierNames = ["starter", "business", "enterprise"];

  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#17232b] text-white">
          <div
            aria-hidden
            className="bg-brand/20 pointer-events-none absolute -top-24 left-1/2 size-[520px] -translate-x-1/2 rounded-full blur-3xl"
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-20 text-center lg:px-[7%] lg:py-28">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-white/50">
              <span className="text-brand mr-2">06</span> PRICING
            </p>
            <h1 className="font-display mx-auto mt-5 max-w-3xl text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold tracking-[-0.03em] leading-[1.05]">
              Plans that scale with{" "}
              <em className="text-brand not-italic">your team.</em>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/65">
              A workspace fee plus a monthly charge for each active seat. Plans and seat prices are loaded from our billing catalog.
            </p>
            <div className="mt-8 inline-flex rounded-lg border border-white/15 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={cn(
                  "rounded-md px-4 py-2 text-sm font-semibold transition-colors",
                  !annual
                    ? "bg-white text-[#17232b]"
                    : "text-white/70 hover:text-white",
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={cn(
                  "rounded-md px-4 py-2 text-sm font-semibold transition-colors",
                  annual
                    ? "bg-white text-[#17232b]"
                    : "text-white/70 hover:text-white",
                )}
              >
                Annual{" "}
                <em className="text-brand not-italic ml-1 text-xs font-bold">
                  save ~15%
                </em>
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-20">
          {catalogError ? (
            <p role="alert" className="mb-6 text-center text-sm text-red-600">
              {catalogError}
            </p>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-3">
            {tierNames.map((tierName) => {
              const tier = plans.find(
                (plan) =>
                  plan.tier === tierName &&
                  plan.interval === (annual ? "yearly" : "monthly"),
              );
              const name =
                tier?.name ??
                tierName.charAt(0).toUpperCase() + tierName.slice(1);
              const accent = tierName === "business";
              return (
              <article
                key={tierName}
                className={cn(
                  "relative flex flex-col rounded-2xl border p-7 sm:p-8",
                  accent
                    ? "border-[#17232b] bg-[#17232b] text-white shadow-[0_24px_60px_-30px_rgba(31,43,48,0.45)]"
                    : "border-border bg-card",
                )}
              >
                {accent && (
                  <span className="bg-brand text-[#17232b] absolute -top-3 left-7 rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-wide">
                    MOST POPULAR
                  </span>
                )}
                <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">{name}</h2>
                <p
                  className={cn(
                    "mt-2 text-sm leading-relaxed",
                    accent ? "text-white/65" : "text-muted-foreground",
                  )}
                >
                  {tier
                    ? tier.max_seats === null
                      ? "No plan seat limit"
                      : `Up to ${tier.max_seats} active seats`
                    : "Plan details load from the billing service."}
                </p>
                <div className="mt-6">
                  <p className="font-display text-3xl font-bold tracking-[-0.03em]">
                    {tier
                      ? formatMoney(
                          tier.workspace_monthly_amount_cents,
                          tier.currency,
                        )
                      : "—"}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-xs",
                      accent ? "text-white/50" : "text-muted-foreground",
                    )}
                  >
                    workspace / month{annual ? " equivalent" : ""}
                  </p>
                  {tier ? (
                    <p className={cn("mt-3 text-xs", accent ? "text-white/65" : "text-muted-foreground")}>
                      {formatMoney(tier.workspace_amount_cents, tier.currency)} workspace{" "}
                      {annual ? "billed annually" : "billed monthly"} +{" "}
                      {formatMoney(tier.seat_amount_cents, tier.currency)} per active seat / month
                      {annual && tier.seat_billed_monthly ? " (billed monthly)" : ""}
                    </p>
                  ) : null}
                </div>
                <ul className="mt-6 flex flex-1 flex-col gap-3">
                  {(tier?.features ?? []).map((feature) => (
                    <li
                      key={feature}
                      className={cn(
                        "flex items-start gap-2.5 text-sm",
                        accent ? "text-white/80" : "text-foreground/80",
                      )}
                    >
                      <Check
                        size={15}
                        className="text-brand mt-0.5 shrink-0"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  variant={accent ? "brand" : "default"}
                  className="mt-8 w-full"
                  size="lg"
                >
                  <Link href="/register">
                    Create an account <ArrowUpRight size={16} />
                  </Link>
                </Button>
              </article>
              );
            })}
          </div>
          <p className="text-muted-foreground mt-6 text-center text-xs">
            Choose or change your plan from Billing after signing in. Prices are provisional and shown in NGN.
          </p>
        </section>

        <section className="border-t border-border bg-muted/40">
          <div className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-20">
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">07</span> USAGE WALLET
            </p>
            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="font-display max-w-md text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.03em] leading-tight">
                Prepaid credits for{" "}
                <em className="text-brand not-italic">usage.</em>
              </h2>
              <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
                Cloud simulations and WhatsApp Voice use a separate prepaid credit balance. The Billing page shows the current credit rates and checkout quote before payment.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {[
                { icon: Sparkles, label: "Cloud simulations", unit: "charged in prepaid credits" },
                { icon: MessageSquare, label: "WhatsApp Voice", unit: "charged in prepaid credits when enabled" },
              ].map(({ icon: Icon, label, unit }) => (
                <div
                  key={label}
                  className="border-border bg-card rounded-xl border p-5"
                >
                  <span className="bg-brand/10 text-brand mb-4 grid size-9 place-items-center rounded-lg">
                    <Icon size={17} />
                  </span>
                  <p className="mt-1 text-sm font-semibold">{label}</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">{unit}</p>
                </div>
              ))}
            </div>

            <p className="text-muted-foreground mt-8 flex items-center gap-2 text-xs">
              <CreditCard size={14} className="text-brand shrink-0" />
              Usage credit rates are separate from workspace and active-seat charges.
            </p>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#17232b] text-white">
          <div
            aria-hidden
            className="bg-brand/20 pointer-events-none absolute top-1/2 left-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-20 text-center lg:px-[7%] lg:py-24">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-white/50">
              <span className="text-brand mr-2">08</span> GET STARTED
            </p>
            <h2 className="font-display mx-auto mt-5 max-w-xl text-[clamp(1.75rem,3.5vw,2.75rem)] font-bold tracking-[-0.03em] leading-tight">
              Ready to see it{" "}
              <em className="text-brand not-italic">in action?</em>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/65">
              Create an account to choose a plan, or book a walkthrough with our team.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/register">
                  Create an account <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Link href="/book-demo">
                  Book a demo <ArrowRight size={14} />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
