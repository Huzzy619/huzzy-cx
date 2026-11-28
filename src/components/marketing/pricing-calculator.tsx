"use client";

import { useEffect, useMemo, useState } from "react";

import { api } from "@/lib/api";
import { formatBillingAmount, type BillingPlan } from "@/lib/billing";

export type RateCard = {
  currency: string;
  credit_price: number;
  rates: { key: string; label: string; unit: "minute" | "call"; credits: number; note: string }[];
};

/** Plain-unit explanation of credits plus a monthly estimate (ACT-55). Every number comes from the API. */
export function PricingCalculator({ plans }: { plans: BillingPlan[] }) {
  const [card, setCard] = useState<RateCard | null>(null);
  const [error, setError] = useState(false);
  // Inputs keep the typed text; numbers are parsed from it, so clearing a field works.
  const [conversationsText, setConversations] = useState("1000");
  const [channel, setChannel] = useState("voice_minute");
  const [minutesText, setMinutes] = useState("3");
  const [planCode, setPlanCode] = useState("");
  const [seatsText, setSeats] = useState("1");
  const conversations = Math.max(0, Number(conversationsText) || 0);
  const minutes = Math.max(0, Number(minutesText) || 0);
  const seats = Math.max(1, Math.floor(Number(seatsText) || 1));

  useEffect(() => {
    api<RateCard>("/api/v1/rate-card")
      .then(setCard)
      .catch(() => setError(true));
  }, []);

  const monthly = useMemo(() => plans.filter((plan) => plan.interval === "monthly").sort((a, b) => a.rank - b.rank), [plans]);
  const plan = monthly.find((row) => row.code === planCode) ?? monthly[0];
  const rate = card?.rates.find((row) => row.key === channel) ?? card?.rates[0];

  if (error) {
    return (
      <p role="alert" className="text-sm text-critical">
        Usage rates are temporarily unavailable, so we can&apos;t estimate right now.
      </p>
    );
  }
  if (!card || !rate) return <p className="text-muted-foreground text-sm">Loading usage rates…</p>;

  const currency = card.currency;
  const money = (major: number) => formatBillingAmount(Math.round(major * 100), currency);
  const units = rate.unit === "minute" ? conversations * minutes : conversations;
  const credits = units * rate.credits;
  const usage = credits * card.credit_price;
  const planMonthly = plan ? (plan.workspace_monthly_amount_cents + plan.seat_amount_cents * seats) / 100 : 0;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">What a credit buys</h3>
        <p className="text-muted-foreground text-sm">
          One credit costs {money(card.credit_price)}. Credits are prepaid and only pay for usage; the plan covers the
          workspace and seats.
        </p>
        <ul className="space-y-2 text-sm" data-cy="rate-card">
          {card.rates.map((row) => {
            const per1000 = Math.floor(1000 / row.credits);
            return (
              <li key={row.key} className="bg-card rounded-xl border p-3">
                <p className="font-semibold">
                  {row.label}: {row.credits} credits per {row.unit}
                </p>
                <p className="text-muted-foreground text-xs">
                  1,000 credits ({money(1000 * card.credit_price)}) ≈ {per1000.toLocaleString()} {row.unit === "minute" ? "minutes of AI voice" : "WhatsApp voice calls"}. {row.note}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <form className="bg-card space-y-4 rounded-2xl border p-5" data-cy="pricing-calculator" onSubmit={(event) => event.preventDefault()}>
        <h3 className="text-lg font-semibold">Estimate your month</h3>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Conversations per month</span>
          <input
            data-cy="calc-conversations"
            type="number"
            min={0}
            value={conversationsText}
            onChange={(event) => setConversations(event.target.value)}
            className="border-input h-10 w-full rounded-lg border bg-transparent px-3"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Channel</span>
          <select data-cy="calc-channel" value={rate.key} onChange={(event) => setChannel(event.target.value)} className="border-input h-10 w-full rounded-lg border bg-transparent px-3">
            {card.rates.map((row) => (
              <option key={row.key} value={row.key}>
                {row.label}
              </option>
            ))}
          </select>
        </label>
        {rate.unit === "minute" ? (
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Average minutes per conversation</span>
            <input
              data-cy="calc-minutes"
              type="number"
              min={0}
              step={0.5}
              value={minutesText}
              onChange={(event) => setMinutes(event.target.value)}
              className="border-input h-10 w-full rounded-lg border bg-transparent px-3"
            />
          </label>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Plan</span>
            <select data-cy="calc-plan" value={plan?.code ?? ""} onChange={(event) => setPlanCode(event.target.value)} className="border-input h-10 w-full rounded-lg border bg-transparent px-3">
              {monthly.map((row) => (
                <option key={row.code} value={row.code}>
                  {row.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Active seats</span>
            <input
              data-cy="calc-seats"
              type="number"
              min={1}
              max={plan?.max_seats ?? undefined}
              value={seatsText}
              onChange={(event) => setSeats(event.target.value)}
              className="border-input h-10 w-full rounded-lg border bg-transparent px-3"
            />
          </label>
        </div>
        <dl className="space-y-1 border-t pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              Usage: {units.toLocaleString()} {rate.unit}s × {rate.credits} credits
            </dt>
            <dd data-cy="calc-usage" className="tabular-nums">
              {credits.toLocaleString()} credits · {money(usage)}
            </dd>
          </div>
          {plan ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                {plan.name} plan, {seats} seat{seats === 1 ? "" : "s"}
              </dt>
              <dd data-cy="calc-plan-cost" className="tabular-nums">
                {money(planMonthly)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between pt-2 text-base font-semibold">
            <dt>Monthly estimate</dt>
            <dd data-cy="calc-total" className="tabular-nums">
              {money(usage + planMonthly)}
            </dd>
          </div>
        </dl>
        <p className="text-muted-foreground text-xs">An estimate from today&apos;s published rates, before tax. Your Billing page shows the exact quote.</p>
      </form>
    </div>
  );
}
