"use client";

import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import Link from "next/link";

import { HeroScene } from "@/components/marketing/hero-scene";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

const pillars = [
  {
    number: "01",
    icon: AudioLines,
    title: "Agents that resolve",
    text: "Specialized AI agents handle real CX work on voice—and WhatsApp—with gated tools and live context.",
    link: "Explore voice AI",
    href: "/platform/voice-ai",
  },
  {
    number: "02",
    icon: Workflow,
    title: "Outcomes, not answers",
    text: "Orchestrate lookups, workflows, and handoffs so conversations end in resolved work—not fluent dead ends.",
    link: "Explore workflows",
    href: "/platform/workflows",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Humans when it matters",
    text: "Escalation, approvals, and supervision stay in the loop. People oversee the fleet—they are not the default queue.",
    link: "See the platform",
    href: "/product",
  },
];

export function LandingHome() {
  return (
    <>
      <SiteHeader overlay />
      <main>
        {/* Hero — one composition: brand, headline, line, CTAs, full-bleed product plane */}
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
                AI agents that{" "}
                <em className="text-brand not-italic">do the work.</em>
              </h1>

              <p
                className="animate-reveal-up mt-5 max-w-md text-[15px] leading-relaxed text-white/68"
                style={{ animationDelay: "240ms" }}
              >
                The agentic CX platform for enterprise ops—compose specialized agents that resolve
                customer work, with humans for escalation and oversight.
              </p>

              <div
                className="animate-reveal-up mt-9 flex flex-wrap items-center gap-3"
                style={{ animationDelay: "340ms" }}
              >
                <Button asChild variant="brand" size="lg">
                  <Link href="/contact">
                    Let&apos;s talk <ArrowUpRight size={16} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <Link href="/product">
                    Meet Kora <ArrowRight size={16} />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Soft bottom fade into next section */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent"
          />
        </section>

        <section
          id="approach"
          className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28"
        >
          <Reveal>
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">02</span> ONE PLATFORM
            </p>
            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="font-display max-w-lg text-[clamp(1.85rem,3.5vw,2.75rem)] leading-tight font-bold tracking-[-0.03em]">
                Agents execute. Humans{" "}
                <em className="text-brand not-italic">escalate.</em>
              </h2>
              <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
                One platform for specialized agents, real channels, gated tools, and supervised
                handoffs—built for African enterprise realities.
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {pillars.map(({ number, icon: Icon, title, text, link, href }, index) => (
              <Reveal key={number} delayMs={index * 90}>
                <article className="group border-t border-border pt-6">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-muted-foreground font-mono text-xs">{number}</span>
                    <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg transition-transform duration-300 group-hover:-translate-y-0.5">
                      <Icon size={18} strokeWidth={1.7} />
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">{title}</h3>
                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{text}</p>
                  <Link
                    href={href}
                    className="text-brand mt-5 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors hover:opacity-80"
                  >
                    {link} <ArrowUpRight size={15} />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/40">
          <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-[5%] py-20 lg:grid-cols-2 lg:gap-16 lg:px-[7%] lg:py-28">
            <Reveal>
              <div className="relative overflow-hidden rounded-2xl bg-[#121c22] p-8 text-white sm:p-10">
                <div
                  aria-hidden
                  className="animate-drift bg-brand/25 absolute -top-16 -right-16 size-52 rounded-full blur-3xl"
                />
                <div className="relative">
                  <div className="mb-8 flex items-center justify-between text-[11px] font-semibold tracking-[0.12em] text-white/50">
                    <span>A CUSTOMER MOMENT</span>
                    <span className="text-brand inline-flex items-center gap-2">
                      <i className="bg-brand size-1.5 animate-pulse rounded-full" />
                      IN PROGRESS
                    </span>
                  </div>
                  <p className="font-display text-brand mb-2 text-5xl leading-none">&ldquo;</p>
                  <p className="font-display text-xl leading-snug font-medium tracking-[-0.02em] sm:text-2xl">
                    I need to move my payment date. Things are a little tight this month.
                  </p>
                  <div className="my-6 h-px bg-white/10" />
                  <p className="text-sm font-semibold">Agent resolves with gated tools.</p>
                  <p className="mt-0.5 text-xs text-white/55">
                    Identity verified · authoritative lookup · outcome ready
                  </p>
                  <div className="mt-6 flex h-10 items-end gap-1">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <span
                        key={i}
                        className="animate-wave-live w-1 origin-bottom rounded-full bg-brand/70"
                        style={{
                          height: `${12 + ((i * 29) % 28)}px`,
                          animationDelay: `${(i % 6) * 0.09}s`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={120}>
              <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                <span className="text-brand mr-2">03</span> OUTCOMES, WITH CONTROLS
              </p>
              <h2 className="font-display mt-4 text-[clamp(1.85rem,3.5vw,2.75rem)] leading-tight font-bold tracking-[-0.03em]">
                Resolution starts with{" "}
                <em className="text-brand not-italic">execution.</em>
              </h2>
              <p className="text-muted-foreground mt-5 max-w-md text-sm leading-relaxed">
                Especially when the request is sensitive. Specialized agents verify identity, call
                enterprise tools under policy, and escalate to a person only when the work needs one.
              </p>
              <Link
                href="/solutions/fintech"
                className="hover:border-brand hover:text-brand mt-6 inline-flex items-center gap-2 border-b border-border pb-1 text-sm font-semibold transition-colors"
              >
                A more considered approach to fintech <ArrowRight size={16} />
              </Link>
            </Reveal>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#0f181d] text-white">
          <div
            aria-hidden
            className="animate-breathe bg-brand/25 pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-24 text-center lg:px-[7%] lg:py-32">
            <Reveal>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-white/50">
                <span className="text-brand mr-2">04</span> START A CONVERSATION
              </p>
              <h2 className="font-display mx-auto mt-5 max-w-2xl text-[clamp(1.9rem,4vw,3rem)] leading-tight font-bold tracking-[-0.03em]">
                Let&apos;s make your <em className="text-brand not-italic">next move</em> a good one.
              </h2>
              <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-white/65">
                Tell us which CX work your agents should resolve first—and where humans must stay
                in the loop.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild variant="brand" size="lg">
                  <Link href="/contact">
                    Book a conversation <ArrowUpRight size={16} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  size="lg"
                  className="text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <Link href="/login">Log in</Link>
                </Button>
              </div>
              <p className="mt-8 text-[11px] font-semibold tracking-[0.14em] text-white/40">
                NO DECK REQUIRED. JUST A GOOD PLACE TO START.
              </p>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
