import { ArrowRight, ArrowUpRight, AudioLines, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Fintech solutions · Kora CX",
  description: "Considered customer care for fintech and financial services on Kora CX.",
};

const principles = [
  {
    icon: Sparkles,
    title: "Start with understanding",
    text: "Recognise what a customer needs before choosing how to respond—especially when money and stress are involved.",
  },
  {
    icon: ShieldCheck,
    title: "Make policy usable",
    text: "Bring approved information into the conversation without burying people in jargon or dead ends.",
  },
  {
    icon: AudioLines,
    title: "Escalate with context",
    text: "Help specialists take over smoothly when the situation needs human care, judgement, or exception handling.",
  },
];

const journeys = [
  {
    title: "Payment hardship",
    steps: ["Intent recognised", "Respectful options surfaced", "Specialist ready if needed"],
  },
  {
    title: "Card dispute",
    steps: ["Case framed clearly", "Evidence prompts ready", "Refund waits for a second approver"],
  },
  {
    title: "Account access",
    steps: ["Identity-aware routing", "Safe self-serve where allowed", "Warm handoff otherwise"],
  },
];

export default function FintechSolutionPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="text-muted-foreground mb-4 text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">SOLUTIONS</span> FINTECH & FINANCIAL SERVICES
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.3rem,4.5vw,3.5rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              More considered{" "}
              <em className="text-brand not-italic">customer care.</em>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-[15px] leading-relaxed">
              Support sensitive conversations with useful context, clear options, and a person in
              control of every important decision.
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
              <span className="text-brand mr-2">01</span> HOW KORA SHOWS UP
            </p>
            <h2 className="font-display mt-3 max-w-xl text-[clamp(1.7rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
              Built for regulated, high-stakes moments.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, text }, i) => (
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

        <section className="bg-[#0f181d] text-white">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <Reveal>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-white/45">
                <span className="text-brand mr-2">02</span> EXAMPLE JOURNEYS
              </p>
              <h2 className="font-display mt-4 max-w-xl text-[clamp(1.7rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
                From first hello to a responsible outcome.
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {journeys.map((journey, i) => (
                <Reveal key={journey.title} delayMs={i * 80}>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                    <p className="font-mono text-[11px] text-white/35">0{i + 1}</p>
                    <h3 className="font-display mt-3 text-lg font-semibold">{journey.title}</h3>
                    <ol className="mt-5 space-y-3">
                      {journey.steps.map((step, si) => (
                        <li key={step} className="flex items-start gap-3 text-sm text-white/65">
                          <span className="text-brand mt-0.5 font-mono text-[10px]">
                            {String(si + 1).padStart(2, "0")}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>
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
