import { ArrowRight, ArrowUpRight, Building2, Headphones, Landmark } from "lucide-react";
import Link from "next/link";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Solutions · Kora CX",
  description: "Industry solutions for fintech and enterprise CX ops built on Kora CX.",
};

const industries = [
  {
    icon: Landmark,
    title: "Fintech & financial services",
    text: "Specialized agents verify identity, look up transactions through your connected systems, and escalate only when policy or complexity requires a human.",
    href: "/solutions/fintech",
    moments: ["Payment hardship", "Card disputes", "Account access"],
  },
  {
    icon: Headphones,
    title: "Enterprise CX ops",
    text: "AI agents resolve routine work; escalation desks, QA, and supervisors oversee the fleet—not a human queue for every contact.",
    href: "/solutions/contact-centres",
    moments: ["Agent resolution", "Escalations", "QA & oversight"],
  },
];

const moments = [
  {
    title: "A customer asks for more time",
    detail: "The agent verifies identity, checks policy via gated tools, and completes or escalates with full context.",
  },
  {
    title: "A human needs the full story",
    detail: "Confirmed handoff with transcript, tool outcomes, and verification state—not a cold transfer.",
  },
  {
    title: "A supervisor sees risk early",
    detail: "Automation health, QA signals, and interventions land where escalations and approvals happen.",
  },
];

export default function SolutionsPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden border-b border-border">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_80%_0%,rgba(244,118,74,0.12),transparent)]"
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="text-muted-foreground mb-5 text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">SOLUTIONS</span> BUILT AROUND REAL MOMENTS
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.4rem,5vw,3.75rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              Care that fits the{" "}
              <em className="text-brand not-italic">industry you serve.</em>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-[15px] leading-relaxed">
              Kora runs specialized agents that resolve the conversations that define your
              operation—not a generic chatbot bolted onto a contact centre.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/contact">
                  Talk through your use case <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/product">
                  See the platform <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-24">
          <Reveal>
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">01</span> INDUSTRIES
            </p>
            <h2 className="font-display mt-3 max-w-lg text-[clamp(1.8rem,3vw,2.5rem)] font-bold tracking-[-0.03em]">
              Start where your customers already are.
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {industries.map(({ icon: Icon, title, text, href, moments: tags }, i) => (
              <Reveal key={title} delayMs={i * 100}>
                <Link
                  href={href}
                  className="border-border hover:border-brand/40 group flex h-full flex-col rounded-2xl border bg-card p-7 transition-colors sm:p-8"
                >
                  <span className="bg-brand/10 text-brand grid size-11 place-items-center rounded-xl">
                    <Icon size={20} />
                  </span>
                  <h3 className="font-display mt-5 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="text-muted-foreground mt-3 flex-1 text-sm leading-relaxed">{text}</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="bg-muted text-muted-foreground rounded-md px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="text-brand mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                    Explore solution <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="bg-[#0f181d] text-white">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <Reveal>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-white/45">
                <span className="text-brand mr-2">02</span> MOMENTS THAT MATTER
              </p>
              <h2 className="font-display mt-4 max-w-xl text-[clamp(1.8rem,3vw,2.5rem)] font-bold tracking-[-0.03em]">
                Designed around the conversation, not the channel.
              </h2>
            </Reveal>

            <ol className="mt-12 space-y-0 border-t border-white/10">
              {moments.map((moment, i) => (
                <Reveal key={moment.title} delayMs={i * 70}>
                  <li className="grid gap-4 border-b border-white/10 py-8 sm:grid-cols-[4rem_1fr_1.2fr] sm:gap-8">
                    <span className="font-mono text-sm text-white/35">0{i + 1}</span>
                    <h3 className="font-display text-lg font-semibold tracking-tight">
                      {moment.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/55">{moment.detail}</p>
                  </li>
                </Reveal>
              ))}
            </ol>

            <div className="mt-12 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-5">
              <Building2 size={18} className="text-brand mt-0.5 shrink-0" />
              <p className="text-sm leading-relaxed text-white/65">
                Building for another vertical? We shape deployments around your policies, systems,
                and risk posture—{" "}
                <Link href="/contact" className="text-brand font-semibold hover:underline">
                  tell us what you need
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        <MarketingCta
          title={
            <>
              Bring a real customer moment. We&apos;ll map it{" "}
              <em className="text-brand not-italic">together.</em>
            </>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
