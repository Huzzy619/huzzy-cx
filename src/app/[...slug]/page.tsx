import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  CircleArrowRight,
  Network,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

/** Capability / company / legal pages that share a compact detail layout.
 *  Platform hub → /product · Solutions hub → /solutions · Resources → /resources */
const pages = {
  "platform/voice-ai": {
    eyebrow: "PLATFORM · VOICE AI",
    title: "Specialized agents that resolve on voice.",
    emphasis: "resolve on voice.",
    intro:
      "Compose task-scoped AI agents that verify identity, call gated enterprise tools, and complete outcomes—or escalate with full context.",
    features: [
      ["Gated tools", "Lookups and actions go through your control plane—never raw model access to backends.", ShieldCheck],
      ["Confirmed handoffs", "Humans pick up with transcript, tool outcomes, and verification state intact.", AudioLines],
      ["Visible outcomes", "Audit what the agent did, what it resolved, and when it escalated.", Sparkles],
    ] as const,
  },
  "platform/workflows": {
    eyebrow: "PLATFORM · WORKFLOWS",
    title: "Turn a conversation into authoritative action.",
    emphasis: "authoritative action.",
    intro:
      "Orchestrate gated tools, waits, and escalation nodes behind your agents so work completes under policy.",
    features: [
      ["Make work legible", "Map each decision and action to an understandable operational flow.", Workflow],
      ["Escalate with control", "Put approvals and human takeover exactly where policy requires them.", Network],
      ["Know what changed", "Follow tool invocations and outcomes through a readable activity history.", Check],
    ] as const,
  },
  "platform/security": {
    eyebrow: "PLATFORM · SECURITY",
    title: "Governance as a control layer.",
    emphasis: "a control layer.",
    intro:
      "Kora enforces allowlists, audit trails, and human escalation so agentic volume scales with reliability.",
    features: [
      ["Designed for oversight", "Make agent activity and outcomes easier for authorised teams to review.", ShieldCheck],
      ["High-risk stays gated", "Sensitive mutations stay deliberate, approved, and visible to the right people.", Check],
      ["Honest by design", "We share the controls in place for your deployment, not unearned badges.", CircleArrowRight],
    ] as const,
  },
  integrations: {
    eyebrow: "INTEGRATIONS",
    title: "Ground agents in systems you trust.",
    emphasis: "systems you trust.",
    intro:
      "Agents resolve work against your backends. Kora connects voice and messaging to the systems of record behind gated tools.",
    features: [
      ["Customer systems", "Connect an OpenAPI or MCP source; enabled tools bring account context into agent calls.", Network],
      ["Telephony & voice", "Bring your own SIP trunk or Twilio numbers, and WhatsApp Business.", AudioLines],
      ["Your workflows", "Move information between approved systems, agents, and humans.", Workflow],
    ] as const,
  },
  "company/about": {
    eyebrow: "ABOUT KORA",
    title: "Agentic CX with humans in oversight.",
    emphasis: "humans in oversight.",
    intro:
      "We believe better customer operations come from specialized AI agents that execute real work, with people for escalation and governance—not chatbots bolted onto a contact centre.",
    features: [
      ["Agents execute", "Specialize, deploy, and orchestrate agents that complete CX outcomes.", Sparkles],
      ["Humans escalate", "Takeover, approvals, and supervision when the work needs a person.", Check],
      ["Accountable outcomes", "Progress matters when teams can audit and stand behind every action.", ShieldCheck],
    ] as const,
  },
  // ACT-53: factual statements only. The full policy and terms are published before paid traffic.
  "legal/privacy": {
    eyebrow: "LEGAL",
    title: "What we collect, plainly.",
    emphasis: "plainly.",
    intro:
      "When you use the Contact or Book demo form we store your name, work email, company, role and message, email them to our sales team, and send you a confirmation. We use them only to answer your enquiry.",
    features: [
      ["Website enquiries", "Kept so we can reply and follow up. Ask us and we delete them.", ShieldCheck],
      ["Workspace data", "Conversation records follow your workspace's retention setting and stay in your organisation.", Check],
      ["Full policy", "Our complete privacy policy is being finalised. Contact us with any question in the meantime.", Network],
    ] as const,
  },
  "legal/terms": {
    eyebrow: "LEGAL",
    title: "Clear terms. Clear expectations.",
    emphasis: "expectations.",
    intro:
      "Public self-serve terms are being finalised. Until they are published, the terms for your workspace are the ones agreed with our team when you subscribe.",
    features: [
      ["Plans and prices", "Plan and seat prices come from our billing catalogue and are shown on the Pricing page.", Check],
      ["Usage credits", "Conversations are paid from prepaid credits at the published rates.", ShieldCheck],
      ["Talk with us", "Ask for the current agreement before you subscribe.", Network],
    ] as const,
  },
  "legal/security": {
    eyebrow: "SECURITY",
    title: "Security is a conversation, not a badge.",
    emphasis: "not a badge.",
    intro:
      "We describe the controls that exist in the product today and make no certification claims.",
    features: [
      ["Access", "Two-factor sign-in, role-based permissions per workspace, and per-organisation data isolation.", ShieldCheck],
      ["Control", "Tools run only from an allowlist; high-risk actions wait for a person to approve them.", Check],
      ["Evidence", "An audit trail of security and operational events, and a retention setting per workspace.", Network],
    ] as const,
  },
} as const;

export function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug: slug.split("/") }));
}

export default async function MarketingDetailPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const page = pages[slug.join("/") as keyof typeof pages];
  if (!page) notFound();

  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-border">
          <div className="mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="text-muted-foreground mb-5 text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">·</span> {page.eyebrow}
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.3rem,4.5vw,3.6rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              {page.title.replace(page.emphasis, "")}
              <em className="text-brand not-italic">{page.emphasis}</em>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-[15px] leading-relaxed">
              {page.intro}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href="/contact">
                  Talk to our team <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/product">
                  Explore the platform <ArrowRight size={14} />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-24">
          <div className="grid gap-8 md:grid-cols-3">
            {page.features.map(([title, body, Icon], index) => (
              <article key={title} className="border-border border-t pt-6">
                <span className="text-muted-foreground font-mono text-xs">0{index + 1}</span>
                <span className="bg-brand/10 text-brand mt-4 mb-4 grid size-10 place-items-center rounded-xl">
                  <Icon size={19} />
                </span>
                <h3 className="mb-2 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <MarketingCta />
      </main>
      <SiteFooter />
    </>
  );
}
