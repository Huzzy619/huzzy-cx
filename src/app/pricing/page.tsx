"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CreditCard,
  MessageSquare,
  PhoneCall,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const tiers = [
  {
    name: "Starter",
    tagline: "For growing support teams getting started with voice AI.",
    seat: { monthly: 45000, annual: 38000 },
    features: [
      "1 workspace · up to 10 agents",
      "Voice AI + WhatsApp",
      "Standard workflows",
      "Email support",
      "30-day interaction history",
    ],
    accent: false,
  },
  {
    name: "Business",
    tagline: "For omnichannel operations that need QA and governance.",
    seat: { monthly: 78000, annual: 66000 },
    features: [
      "Up to 50 agents",
      "All channels + SIP trunks",
      "QA studio & four-eyes approvals",
      "Interventions & coaching",
      "Developer API & webhooks",
      "90-day history",
    ],
    accent: true,
  },
  {
    name: "Enterprise",
    tagline: "For regulated, multi-workspace organisations at scale.",
    seat: { monthly: 120000, annual: 102000 },
    features: [
      "Unlimited agents & workspaces",
      "Dedicated data residency",
      "SSO, SCIM & advanced RBAC",
      "Custom retention & audit export",
      "99.95% uptime SLA",
      "Named customer success manager",
    ],
    accent: false,
  },
];

const wallet = [
  { icon: PhoneCall, label: "Voice minutes", unit: "per minute", price: "₦42" },
  { icon: MessageSquare, label: "Messaging", unit: "per message", price: "₦18" },
  { icon: Sparkles, label: "AI resolutions", unit: "per resolved conversation", price: "₦120" },
  { icon: Users, label: "Extra seats", unit: "per seat / month", price: "₦38,000" },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const naira = (value: number) => `₦${value.toLocaleString()}`;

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
              Transparent seat licensing, billed on Lago, plus a prepaid usage wallet for minutes, messages and AI resolutions. Top up as you grow.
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
                  save ~20%
                </em>
              </button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-20">
          <div className="grid gap-6 lg:grid-cols-3">
            {tiers.map((tier) => (
              <article
                key={tier.name}
                className={cn(
                  "relative flex flex-col rounded-2xl border p-7 sm:p-8",
                  tier.accent
                    ? "border-[#17232b] bg-[#17232b] text-white shadow-[0_24px_60px_-30px_rgba(31,43,48,0.45)]"
                    : "border-border bg-card",
                )}
              >
                {tier.accent && (
                  <span className="bg-brand text-[#17232b] absolute -top-3 left-7 rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-wide">
                    MOST POPULAR
                  </span>
                )}
                <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                  {tier.name}
                </h2>
                <p
                  className={cn(
                    "mt-2 text-sm leading-relaxed",
                    tier.accent ? "text-white/65" : "text-muted-foreground",
                  )}
                >
                  {tier.tagline}
                </p>
                <div className="mt-6">
                  <p className="font-display text-3xl font-bold tracking-[-0.03em]">
                    {naira(annual ? tier.seat.annual : tier.seat.monthly)}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-xs",
                      tier.accent ? "text-white/50" : "text-muted-foreground",
                    )}
                  >
                    per agent / month {annual ? "· billed annually" : ""}
                  </p>
                </div>
                <ul className="mt-6 flex flex-1 flex-col gap-3">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className={cn(
                        "flex items-start gap-2.5 text-sm",
                        tier.accent ? "text-white/80" : "text-foreground/80",
                      )}
                    >
                      <Check
                        size={15}
                        className={cn(
                          "mt-0.5 shrink-0",
                          tier.accent ? "text-brand" : "text-brand",
                        )}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  variant={tier.accent ? "brand" : "default"}
                  className="mt-8 w-full"
                  size="lg"
                >
                  <Link href="/contact">
                    Talk to sales <ArrowRight size={16} />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-border bg-muted/40">
          <div className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-20">
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">07</span> USAGE WALLET
            </p>
            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="font-display max-w-md text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.03em] leading-tight">
                Pay for what you{" "}
                <em className="text-brand not-italic">use.</em>
              </h2>
              <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
                Pre-fund your wallet. Consumption is metered live and drawn down automatically—no surprise invoices.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {wallet.map(({ icon: Icon, label, unit, price }) => (
                <div
                  key={label}
                  className="border-border bg-card rounded-xl border p-5"
                >
                  <span className="bg-brand/10 text-brand mb-4 grid size-9 place-items-center rounded-lg">
                    <Icon size={17} />
                  </span>
                  <p className="font-display text-2xl font-bold tracking-[-0.02em]">
                    {price}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{label}</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">{unit}</p>
                </div>
              ))}
            </div>

            <p className="text-muted-foreground mt-8 flex items-center gap-2 text-xs">
              <CreditCard size={14} className="text-brand shrink-0" />
              Seat licensing is invoiced monthly. Usage is drawn from your prepaid wallet.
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
              Start a 14-day guided trial or book a walkthrough with our team.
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
