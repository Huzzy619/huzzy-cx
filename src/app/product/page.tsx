import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Network,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import Link from "next/link";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Platform · Kora CX",
  description:
    "Agentic CX platform: specialized AI agents resolve customer work; humans escalate and supervise.",
};

const modules = [
  {
    icon: AudioLines,
    title: "AI agents",
    text: "Compose and deploy specialized agents that verify, look up, and complete CX outcomes on voice.",
    href: "/platform/voice-ai",
  },
  {
    icon: Workflow,
    title: "Orchestration",
    text: "Workflows and gated tools turn intent into authoritative actions across your backends.",
    href: "/platform/workflows",
  },
  {
    icon: Network,
    title: "Escalation ops",
    text: "Human desk, queues, and live context for takeover—not the default path for every contact.",
    href: "/product#operations",
  },
  {
    icon: ShieldCheck,
    title: "Governance",
    text: "Allowlists, approvals, audit trails, and quality controls so volume scales with reliability.",
    href: "/platform/security",
  },
];

const layers = [
  {
    label: "Channels",
    items: ["Voice", "WhatsApp", "Chat (later)", "Email (later)"],
  },
  {
    label: "Intelligence",
    items: ["Specialized agents", "Context", "Dispatch", "QA signals"],
  },
  {
    label: "Action",
    items: ["Gated tools", "Workflows", "Approvals", "Escalations"],
  },
];

export default function PlatformPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#0f181d] text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 60% 50% at 15% 20%, rgba(244,118,74,0.28), transparent), radial-gradient(ellipse 45% 40% at 85% 70%, rgba(244,118,74,0.12), transparent)",
            }}
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="mb-5 text-[11px] font-semibold tracking-[0.16em] text-white/55">
              <span className="text-brand mr-2">PLATFORM</span> AGENTIC CX
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              Agents that work. Humans that{" "}
              <em className="text-brand not-italic">oversee.</em>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/68">
              One platform to compose specialized AI agents, run them on real channels, ground them
              in enterprise tools, and escalate to people when the work needs a human.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/contact">
                  Talk to our team <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Link href="/resources">
                  API documentation <ArrowRight size={16} />
                </Link>
              </Button>
            </div>

            <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map(({ icon: Icon, title, text, href }) => (
                <Link
                  key={title}
                  href={href}
                  className="group bg-[#121c22] p-5 transition-colors hover:bg-[#162229] sm:p-6"
                >
                  <span className="bg-brand/15 text-brand mb-4 grid size-9 place-items-center rounded-lg">
                    <Icon size={17} />
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight">{title}</h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/55">{text}</p>
                  <span className="text-brand mt-4 inline-flex items-center gap-1 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100">
                    Explore <ArrowRight size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="operations" className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
          <Reveal>
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">01</span> HOW IT FITS TOGETHER
            </p>
            <h2 className="font-display mt-4 max-w-xl text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.03em]">
              Three layers. One agentic spine.
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {layers.map((layer, i) => (
              <Reveal key={layer.label} delayMs={i * 80}>
                <div className="border-border rounded-2xl border p-6">
                  <p className="font-mono text-[11px] text-muted-foreground">0{i + 1}</p>
                  <h3 className="font-display mt-3 text-xl font-semibold tracking-tight">
                    {layer.label}
                  </h3>
                  <ul className="mt-5 space-y-2">
                    {layer.items.map((item) => (
                      <li
                        key={item}
                        className="text-muted-foreground flex items-center gap-2 text-sm"
                      >
                        <span className="bg-brand size-1 rounded-full" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/35">
          <div className="mx-auto max-w-[1440px] space-y-16 px-[5%] py-20 lg:px-[7%] lg:py-28">
            {[
              {
                eyebrow: "AGENTS",
                title: "Specialize the agent. Publish. Resolve.",
                text: "Task-scoped agents reason through requests, call gated tools, and complete outcomes—or hand off with full context.",
                href: "/platform/voice-ai",
                link: "Explore voice AI",
              },
              {
                eyebrow: "WORKFLOWS",
                title: "Turn a conversation into authoritative action.",
                text: "Map decisions to operational flows, keep approvals where policy needs them, and leave a readable trail.",
                href: "/platform/workflows",
                link: "Explore workflows",
              },
              {
                eyebrow: "TRUST",
                title: "Governance as a control layer.",
                text: "Allowlists, audit, and human escalation designed for teams that answer to regulators and customers alike.",
                href: "/platform/security",
                link: "Explore security",
              },
            ].map((row, i) => (
              <Reveal key={row.eyebrow} delayMs={i * 60}>
                <div
                  className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-16 ${
                    i % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
                  }`}
                >
                  <div>
                    <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                      <span className="text-brand mr-2">0{i + 2}</span> {row.eyebrow}
                    </p>
                    <h2 className="font-display mt-3 text-[clamp(1.7rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
                      {row.title}
                    </h2>
                    <p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed">
                      {row.text}
                    </p>
                    <Link
                      href={row.href}
                      className="text-brand mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                    >
                      {row.link} <ArrowRight size={14} />
                    </Link>
                  </div>
                  <div className="bg-[#121c22] relative min-h-[200px] overflow-hidden rounded-2xl p-6 text-white">
                    <div
                      aria-hidden
                      className="bg-brand/20 absolute -top-10 -right-10 size-40 rounded-full blur-3xl"
                    />
                    <p className="relative text-[11px] font-semibold tracking-[0.14em] text-white/40">
                      MODULE
                    </p>
                    <p className="font-display relative mt-6 text-2xl font-semibold tracking-tight">
                      {row.eyebrow}
                    </p>
                    <p className="relative mt-2 max-w-xs text-sm text-white/55">{row.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <MarketingCta />
      </main>
      <SiteFooter />
    </>
  );
}
