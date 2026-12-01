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
import { InterventionScene } from "@/components/marketing/scenes/proof-scenes";
import {
  CampaignScene,
  QualityScene,
  StudioScene,
  WorkflowScene,
} from "@/components/marketing/scenes/product-scenes";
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
    text: "Specialized agents that verify, look up and resolve.",
    href: "/platform/voice-ai",
  },
  {
    icon: Workflow,
    title: "Orchestration",
    text: "Turn a conversation into the right action.",
    href: "/platform/workflows",
  },
  {
    icon: Network,
    title: "Escalation ops",
    text: "People step in with full context.",
    href: "/product#operations",
  },
  {
    icon: ShieldCheck,
    title: "Governance",
    text: "Allowlists, approvals and an audit trail.",
    href: "/platform/security",
  },
];

const rows = [
  {
    id: "studio",
    eyebrow: "AGENT STUDIO",
    title: "Build it. Check it. Test it.",
    text: "The studio flags problems as you type and won't publish a draft that fails a critical test.",
    chips: ["Inline checks", "Try it in the browser", "Diff and rollback", "Test suites"],
    href: "/register",
    link: "Start free",
    Visual: StudioScene,
  },
  {
    id: "workflows",
    eyebrow: "WORKFLOWS",
    title: "See the path every call took.",
    text: "Optional visual journeys with waits, branches and approvals, on a durable engine.",
    chips: ["Templates", "Diff before publish", "Real-run overlay"],
    href: "/platform/workflows",
    link: "Explore workflows",
    Visual: WorkflowScene,
  },
  {
    id: "operations",
    eyebrow: "ESCALATION AND SUPERVISION",
    title: "People step in only when needed.",
    text: "Handoffs arrive with full context. Supervisors join any live call without rejoining.",
    chips: ["Monitor · Whisper · Barge · Take over", "Four-eyes approvals", "Voice and WhatsApp desk"],
    href: "/solutions/contact-centres",
    link: "See it for contact centres",
    Visual: InterventionScene,
  },
  {
    id: "quality",
    eyebrow: "REPLAY AND QUALITY",
    title: "Every conversation, scored.",
    text: "Each score links to the moment in the recording it came from.",
    chips: ["Five-part rubric", "PII removed first", "Agents can dispute", "Turn a call into a test"],
    href: null,
    link: "",
    Visual: QualityScene,
  },
  {
    id: "campaigns",
    eyebrow: "OUTBOUND CAMPAIGNS",
    title: "AI agents that make the call.",
    text: "Know who can be called, and what it costs, before you press start.",
    chips: ["CSV checks", "Consent and opt-outs", "Local contact hours", "Naira estimate"],
    href: null,
    link: "",
    Visual: CampaignScene,
  },
] as const;

const layers = [
  {
    label: "Channels",
    items: ["Voice (browser and phone)", "WhatsApp", "Web chat (coming soon)", "Email (coming soon)"],
  },
  {
    label: "Intelligence",
    items: ["Specialized agents", "Templates and test suites", "Your tools via OpenAPI or MCP", "Automatic QA"],
  },
  {
    label: "Action",
    items: ["Tools behind an allowlist", "Workflows", "Four-eyes approvals", "Escalations with context"],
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
              Build, test, run and supervise AI agents on one platform.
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

        <section id="channels" className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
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
          <div className="mx-auto max-w-[1440px] space-y-20 px-[5%] py-20 lg:space-y-28 lg:px-[7%] lg:py-28">
            {rows.map((row, i) => (
              <Reveal key={row.id}>
                <div
                  id={row.id}
                  className={`grid scroll-mt-24 items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                    i % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
                  }`}
                >
                  <div>
                    <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                      <span className="text-brand mr-2">0{i + 2}</span> {row.eyebrow}
                    </p>
                    <h2 className="font-display mt-3 text-[clamp(1.7rem,3vw,2.4rem)] leading-tight font-bold tracking-[-0.03em]">
                      {row.title}
                    </h2>
                    <p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed">
                      {row.text}
                    </p>
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {row.chips.map((chip) => (
                        <li
                          key={chip}
                          className="bg-background rounded-full border border-border px-3 py-1 text-xs font-medium"
                        >
                          {chip}
                        </li>
                      ))}
                    </ul>
                    {row.href ? (
                      <Link
                        href={row.href}
                        className="text-brand-text mt-6 inline-flex items-center gap-1.5 text-sm font-semibold"
                      >
                        {row.link} <ArrowRight size={14} />
                      </Link>
                    ) : null}
                  </div>
                  <row.Visual />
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
