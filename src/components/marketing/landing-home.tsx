"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Code2,
  CreditCard,
  FlaskConical,
  GitBranch,
  Megaphone,
  MessageCircle,
  PhoneCall,
  PlayCircle,
  ShoppingBag,
  Stethoscope,
  Truck,
} from "lucide-react";
import Link from "next/link";

import { useScene } from "@/components/marketing/anime/use-scene";
import { FactsBand } from "@/components/marketing/facts-band";
import { HeroScene } from "@/components/marketing/hero-scene";
import { HeroStory } from "@/components/marketing/hero-story";
import { LoopDiagram } from "@/components/marketing/loop-diagram";
import { Reveal } from "@/components/marketing/reveal";
import { ApprovalScene, InterventionScene, PublishGateScene } from "@/components/marketing/scenes/proof-scenes";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

/**
 * Show, don't tell: each section is one headline, at most one line, and a scene that carries the
 * meaning. ACT-53: every scene and line maps to a shipped console feature.
 */

const proofs = [
  {
    eyebrow: "TEST SUITES",
    title: "Nothing ships",
    emphasis: "untested.",
    line: "If a critical test fails, the draft can't go live.",
    href: "/product#studio",
    Scene: PublishGateScene,
  },
  {
    eyebrow: "LIVE SUPERVISION",
    title: "Step in without",
    emphasis: "hanging up.",
    line: "Who hears whom is enforced in the audio, not just the screen.",
    href: "/product#operations",
    Scene: InterventionScene,
  },
  {
    eyebrow: "HIGH-RISK ACTIONS",
    title: "No one approves",
    emphasis: "their own request.",
    line: "Refunds and reversals wait for a second person.",
    href: "/solutions/fintech",
    Scene: ApprovalScene,
  },
];

const capabilities = [
  { icon: Megaphone, title: "Outbound campaigns", line: "CSV checks, consent and contact hours.", href: "/product#campaigns" },
  { icon: PlayCircle, title: "Replay", line: "Every turn and tool call on one timeline.", href: "/product#quality" },
  { icon: FlaskConical, title: "Automatic QA", line: "Scores linked to the moment they came from.", href: "/product#quality" },
  { icon: GitBranch, title: "Workflow canvas", line: "Visual journeys with a diff before publish.", href: "/product#workflows" },
  { icon: MessageCircle, title: "WhatsApp", line: "Same desk as voice, 24-hour window enforced.", href: "/product#operations" },
  { icon: PhoneCall, title: "Your telephony", line: "Your SIP trunk or Twilio numbers.", href: "/integrations" },
  { icon: Code2, title: "API and webhooks", line: "Scoped keys and signed webhooks, every plan.", href: "/resources" },
  { icon: Banknote, title: "Priced in naira", line: "NGN plans and cost estimates up front.", href: "/pricing" },
];

const templates = [
  { icon: CreditCard, title: "Card block", industry: "Fintech" },
  { icon: Truck, title: "Delivery status", industry: "Logistics" },
  { icon: Stethoscope, title: "Appointments", industry: "Healthcare" },
  { icon: ShoppingBag, title: "Order status", industry: "Retail" },
];

function Eyebrow({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
      <span className="text-brand mr-2">{n}</span> {children}
    </p>
  );
}

function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2
      className={`font-display mt-4 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-bold tracking-[-0.035em] ${className}`}
    >
      {children}
    </h2>
  );
}

/** Template chips take turns lighting up: "pick one and go". */
function TemplateChips() {
  const ref = useScene(({ $, timeline }) => {
    const tl = timeline({ loopDelay: 0 });
    const glows = $("[data-anim=tglow]");
    tl.set(glows, { opacity: 0 }, 0);
    glows.forEach((g, i) => {
      tl.add(g, { opacity: [0, 1], duration: 300 }, i * 1100);
      tl.add(g, { opacity: [1, 0], duration: 300 }, i * 1100 + 900);
    });
    return tl;
  });
  return (
    <div ref={ref} className="grid grid-cols-2 gap-3">
      {templates.map(({ icon: Icon, title, industry }) => (
        <div
          key={title}
          className="bg-background relative flex items-center gap-3 overflow-hidden rounded-2xl border border-border p-4 sm:p-5"
        >
          <span
            data-anim="tglow"
            aria-hidden
            className="border-brand/60 bg-brand/5 pointer-events-none absolute inset-0 rounded-2xl border-2 opacity-0"
          />
          <span className="bg-brand/10 text-brand relative grid size-10 shrink-0 place-items-center rounded-xl">
            <Icon size={18} />
          </span>
          <span className="relative min-w-0">
            <span className="text-muted-foreground block text-[11px] font-semibold tracking-wide uppercase">
              {industry}
            </span>
            <span className="font-display block truncate font-semibold tracking-tight">{title}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function LandingHome() {
  return (
    <>
      <SiteHeader overlay />
      <main>
        {/* Hero */}
        <section className="relative isolate min-h-svh overflow-hidden bg-[#0f181d] text-white">
          <HeroScene />
          <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-[1440px] flex-col justify-center px-[5%] py-28 lg:px-[7%]">
            <div className="max-w-xl max-md:relative max-md:z-10">
              <p
                className="animate-reveal-up font-display mb-7 text-[clamp(2.75rem,8vw,4.5rem)] leading-none font-extrabold tracking-[-0.06em]"
                style={{ animationDelay: "40ms" }}
              >
                kora
                <span className="ml-1.5 text-[clamp(1.1rem,2.4vw,1.55rem)] font-semibold tracking-[-0.02em] text-[#8a9a9c]">
                  cx
                </span>
              </p>
              <h1
                className="animate-reveal-up font-display text-[clamp(2.15rem,5vw,3.6rem)] leading-[1.05] font-bold tracking-[-0.035em]"
                style={{ animationDelay: "140ms" }}
              >
                AI agents that <em className="text-brand not-italic">do the work.</em>
              </h1>
              <p
                className="animate-reveal-up mt-5 max-w-md text-[15px] leading-relaxed text-white/70"
                style={{ animationDelay: "240ms" }}
              >
                Voice and WhatsApp agents you can test, supervise and trust with real customers.
              </p>
              <div
                className="animate-reveal-up mt-9 flex flex-wrap items-center gap-3"
                style={{ animationDelay: "340ms" }}
              >
                <Button asChild variant="brand" size="lg">
                  <Link href="/register">
                    Start free <ArrowUpRight size={16} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <Link href="/contact">
                    Talk to our team <ArrowRight size={16} />
                  </Link>
                </Button>
              </div>
              {/* Below md the story sits under the copy instead of behind it. */}
              <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#121c22] md:hidden">
                <HeroStory cy="hero-story-mobile" />
              </div>
            </div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent"
          />
        </section>

        {/* 01 — The loop */}
        <section id="approach" className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
          <Reveal>
            <Eyebrow n="01">THE FULL LOOP</Eyebrow>
            <H2 className="max-w-2xl">
              Most tools stop at the call. <em className="text-brand not-italic">Kora doesn&apos;t.</em>
            </H2>
          </Reveal>
          <LoopDiagram />
        </section>

        {/* 02–04 — Proof scenes */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto max-w-[1440px] space-y-20 px-[5%] py-20 lg:space-y-28 lg:px-[7%] lg:py-28">
            {proofs.map(({ eyebrow, title, emphasis, line, href, Scene }, i) => (
              <div
                key={eyebrow}
                className={`grid items-center gap-10 lg:gap-16 ${
                  i % 2 === 1
                    ? "lg:grid-cols-[1fr_0.85fr] lg:[&>*:first-child]:order-2"
                    : "lg:grid-cols-[0.85fr_1fr]"
                }`}
              >
                <Reveal>
                  <Eyebrow n={`0${i + 2}`}>{eyebrow}</Eyebrow>
                  <H2>
                    {title} <em className="text-brand not-italic">{emphasis}</em>
                  </H2>
                  <p className="text-muted-foreground mt-4 max-w-sm text-[15px] leading-relaxed">{line}</p>
                  <Link
                    href={href}
                    className="text-brand-text mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                  >
                    See how <ArrowRight size={14} />
                  </Link>
                </Reveal>
                <Scene />
              </div>
            ))}
          </div>
        </section>

        {/* Facts */}
        <section className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-24">
          <FactsBand />
        </section>

        {/* 05 — Capabilities: titles only, a line on hover/focus */}
        <section id="platform" className="border-t border-border">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <Reveal>
              <Eyebrow n="05">ALSO IN THE BOX</Eyebrow>
              <H2 className="max-w-xl">
                One workspace for the <em className="text-brand not-italic">whole operation.</em>
              </H2>
            </Reveal>
            <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {capabilities.map(({ icon: Icon, title, line, href }, i) => (
                <Reveal key={title} delayMs={(i % 4) * 60}>
                  <Link
                    href={href}
                    className="group hover:border-brand/50 focus-visible:border-brand/50 relative flex h-full min-h-32 flex-col justify-between overflow-hidden rounded-2xl border border-border p-4 transition-colors sm:p-5 lg:min-h-40"
                  >
                    <span className="bg-brand/10 text-brand grid size-10 place-items-center rounded-xl transition-transform duration-300 group-hover:rotate-[-6deg]">
                      <Icon size={18} strokeWidth={1.8} />
                    </span>
                    <span className="mt-4 transition-transform duration-300 lg:group-hover:-translate-y-6 lg:group-focus-visible:-translate-y-6">
                      <span className="font-display flex items-center justify-between gap-2 text-[15px] font-semibold tracking-tight">
                        {title}
                        <ArrowRight
                          size={14}
                          className="text-brand-text shrink-0 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </span>
                    <span className="text-muted-foreground absolute inset-x-5 bottom-4 hidden translate-y-2 text-[13px] leading-snug opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 lg:block">
                      {line}
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 06 — Templates */}
        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-[5%] py-20 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:px-[7%] lg:py-24">
            <Reveal>
              <Eyebrow n="06">START FROM A TEMPLATE</Eyebrow>
              <H2>
                A working agent <em className="text-brand not-italic">in minutes.</em>
              </H2>
              <p className="text-muted-foreground mt-4 max-w-sm text-[15px] leading-relaxed">
                Pick one, talk to it in your browser, then make it yours.
              </p>
              <Button asChild variant="brand" size="lg" className="mt-7">
                <Link href="/register">
                  Start free <ArrowUpRight size={16} />
                </Link>
              </Button>
            </Reveal>
            <TemplateChips />
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden bg-[#0f181d] text-white">
          <div
            aria-hidden
            className="animate-breathe bg-brand/25 pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-24 text-center lg:px-[7%] lg:py-32">
            <Reveal>
              <h2 className="font-display mx-auto max-w-2xl text-[clamp(1.9rem,4vw,3rem)] leading-tight font-bold tracking-[-0.03em]">
                Let&apos;s make your <em className="text-brand not-italic">next move</em> a good one.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[15px] text-white/70">
                Build your first agent today, or talk it through with us.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild variant="brand" size="lg">
                  <Link href="/register">
                    Start free <ArrowUpRight size={16} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <Link href="/contact">Book a conversation</Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
