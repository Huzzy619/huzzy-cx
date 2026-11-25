export type BillingPlan = {
  code: string;
  tier: string;
  name: string;
  interval: "monthly" | "yearly";
  interval_months: number;
  currency: string;
  workspace_amount_cents: number;
  workspace_monthly_amount_cents: number;
  seat_amount_cents: number;
  seat_billed_monthly: boolean;
  max_seats: number | null;
  rank: number;
  features: string[];
  entitlements: Record<string, boolean | number>;
};

export function formatBillingAmount(amountCents: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountCents / 100);
}
