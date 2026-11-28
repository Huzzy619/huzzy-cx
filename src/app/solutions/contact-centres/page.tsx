import { ArrowRight, ArrowUpRight, Check, Network, Sparkles } from "lucide-react";
import Link from "next/link";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Enterprise CX ops · Kora CX",
  description:
    "Specialized AI agents resolve CX work; humans escalate, approve, and supervise on one platform.",
};

const pillars = [
  {
    icon: Sparkles,
    title: "Agents resolve first",
    text: "Specialized AI agents handle routine contacts end to end—with gated tools and live enterprise context.",
  },
  {
    icon: Network,
    title: "One interaction model",
    text: "Voice and WhatsApp share the same lifecycle, audit trail, and handoff semantics—queues are for escalation.",
  },
  {
    icon: Check,
    title: "Humans oversee the fleet",
    text: "Escalation desks, approvals, QA, and supervisor interventions when the work needs a person—not for every call.",
  },
];

const roles = [
  {
    role: "AI agents",
    focus: "Default execution path: verify, look up, complete outcomes, or request a controlled handoff.",
  },
  {
    role: "Escalation agents",
    focus: "Take over with full transcript, tool outcomes, and verification state—never a cold transfer.",
  },
  {
    role: "Supervisors & QA",
    focus: "Watch automation health, intervene on escalations, score interactions, and approve high-risk actions.",
  },
];

export default function ContactCentresSolutionPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="text-muted-foreground mb-4 text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">SOLUTIONS</span> ENTERPRISE CX OPS
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.3rem,4.5vw,3.5rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              Hybrid workforce,{" "}
              <em className="text-brand not-italic">agentic first.</em>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-[15px] leading-relaxed">
              Run specialized AI agents as the primary path for customer work, with a CCaaS-shaped
              human layer for escalation, approvals, and supervision—not a classic contact centre
              with a chatbot bolted on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/contact">
                  Talk to our team <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/solutions">
                  All solutions <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-24">
          <Reveal>
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">01</span> HOW IT WORKS
            </p>
            <h2 className="font-display mt-3 max-w-xl text-[clamp(1.7rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
              Execution first. Oversight by design.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {pillars.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delayMs={i * 80}>
                <article className="border-border border-t pt-6">
                  <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg">
                    <Icon size={17} />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/35">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <Reveal>
              <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                <span className="text-brand mr-2">02</span> BY ROLE
              </p>
              <h2 className="font-display mt-3 max-w-xl text-[clamp(1.7rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
                Different jobs. Shared interaction model.
              </h2>
            </Reveal>
            <div className="mt-12 divide-y divide-border border-y border-border">
              {roles.map((item, i) => (
                <Reveal key={item.role} delayMs={i * 70}>
                  <div className="grid gap-3 py-8 sm:grid-cols-[12rem_1fr] sm:gap-10">
                    <h3 className="font-display text-lg font-semibold tracking-tight">{item.role /* check-enums: allow (static marketing copy) */}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{item.focus}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <MarketingCta />
      </main>
      <SiteFooter />
    </>
  );
}
