import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Code2,
  ExternalLink,
  FileCode2,
  KeyRound,
  Webhook,
} from "lucide-react";
import Link from "next/link";

import { MarketingCta } from "@/components/marketing/marketing-cta";
import { Reveal } from "@/components/marketing/reveal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiDocs, DOCS_BASE, docsUrl } from "@/lib/docs";

export const metadata = {
  title: "Resources · Kora CX",
  description: "API documentation, guides, and developer resources for Kora CX.",
};

const perspectives = [
  {
    title: "A human handoff is a product feature",
    text: "Why the transition between automation and a person deserves careful design.",
  },
  {
    title: "Voice AI needs more than a voice",
    text: "The operational context that makes a voice experience genuinely useful.",
  },
  {
    title: "Trust lives in the details",
    text: "A closer look at visibility and control in customer operations.",
  },
];

const quickLinks = [
  { icon: KeyRound, label: "Auth", href: docsUrl("api/authentication") },
  { icon: FileCode2, label: "API reference", href: docsUrl("api/reference") },
  { icon: Webhook, label: "Webhooks", href: docsUrl("api/webhooks") },
  { icon: Code2, label: "SDKs", href: docsUrl("sdks") },
];

export default function ResourcesPage() {
  const mintlifyReady = DOCS_BASE.startsWith("http");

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
                "radial-gradient(ellipse 55% 45% at 70% 30%, rgba(244,118,74,0.22), transparent)",
            }}
          />
          <div className="relative mx-auto max-w-[1440px] px-[5%] py-20 lg:px-[7%] lg:py-28">
            <p className="mb-5 text-[11px] font-semibold tracking-[0.16em] text-white/55">
              <span className="text-brand mr-2">RESOURCES</span> DOCS & DEVELOPER GUIDES
            </p>
            <h1 className="font-display max-w-3xl text-[clamp(2.4rem,5vw,3.75rem)] leading-[1.05] font-bold tracking-[-0.04em]">
              Build on Kora with{" "}
              <em className="text-brand not-italic">clear documentation.</em>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/68">
              API references, webhooks, and guides for integrating voice, workflows, and customer
              operations into your stack.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link href={docsUrl("getting-started")}>
                  Get started <ArrowUpRight size={16} />
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Link href={docsUrl("api/reference")}>
                  API reference <ArrowRight size={16} />
                </Link>
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap gap-2">
              {quickLinks.map(({ icon: Icon, label, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-white/75 transition-colors hover:border-brand/40 hover:text-white"
                >
                  <Icon size={14} className="text-brand" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-24">
          <Reveal>
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                  <span className="text-brand mr-2">01</span> API DOCUMENTATION
                </p>
                <h2 className="font-display mt-3 text-[clamp(1.8rem,3vw,2.4rem)] font-bold tracking-[-0.03em]">
                  Everything you need to integrate.
                </h2>
              </div>
              <Badge variant="outline" className="w-fit gap-1.5 rounded-md font-medium">
                <BookOpen size={12} />
                {mintlifyReady ? "Hosted on Mintlify" : "Mintlify docs coming soon"}
              </Badge>
            </div>
          </Reveal>

          {!mintlifyReady ? (
            <Reveal>
              <p className="text-muted-foreground mb-8 max-w-2xl text-sm leading-relaxed">
                Links below point at <code className="text-foreground font-mono text-[12px]">{DOCS_BASE}</code>.
                When Mintlify is connected, set{" "}
                <code className="text-foreground font-mono text-[12px]">NEXT_PUBLIC_DOCS_URL</code> to
                your docs host and these paths resolve there automatically.
              </p>
            </Reveal>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {apiDocs.map((doc, i) => (
              <Reveal key={doc.title} delayMs={i * 50}>
                <Link
                  href={doc.href}
                  className="border-border hover:border-brand/40 group flex h-full flex-col rounded-2xl border bg-card p-5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary" className="rounded-md text-[10px] font-semibold tracking-wide">
                      {doc.tag}
                    </Badge>
                    <ExternalLink
                      size={14}
                      className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight">{doc.title}</h3>
                  <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
                    {doc.description}
                  </p>
                  <span className="text-brand mt-4 inline-flex items-center gap-1 text-xs font-semibold">
                    Open docs <ArrowRight size={12} />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/35">
          <div className="mx-auto max-w-[1440px] px-[5%] py-16 lg:px-[7%] lg:py-24">
            <Reveal>
              <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
                <span className="text-brand mr-2">02</span> PERSPECTIVES
              </p>
              <h2 className="font-display mt-3 max-w-lg text-[clamp(1.7rem,3vw,2.3rem)] font-bold tracking-[-0.03em]">
                Notes on better customer operations.
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {perspectives.map((item, i) => (
                <Reveal key={item.title} delayMs={i * 70}>
                  <article className="border-border border-t pt-5">
                    <h3 className="font-display text-lg font-semibold tracking-tight">{item.title}</h3>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{item.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <MarketingCta
          title={
            <>
              Need help integrating?{" "}
              <em className="text-brand not-italic">We&apos;re here.</em>
            </>
          }
          label="Talk to our team"
        />
      </main>
      <SiteFooter />
    </>
  );
}
