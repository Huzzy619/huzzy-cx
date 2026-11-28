import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { apiDocs, apiReferenceUrl, DOCS_BASE } from "@/lib/docs";

export const metadata = {
  title: "Documentation · Kora CX",
  description: "Placeholder for Kora CX API documentation. Mintlify hosting coming soon.",
};

const titles: Record<string, string> = {
  "getting-started": "Getting started",
  "api/authentication": "Authentication",
  "api/reference": "REST API reference",
  "api/webhooks": "Webhooks",
  voice: "Voice & telephony",
  sdks: "SDKs & examples",
};

export default async function DocsPlaceholderPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const path = slug?.join("/") ?? "";
  const title = (path && titles[path]) || "Documentation";
  const mintlifyReady = DOCS_BASE.startsWith("http");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[800px] px-[5%] py-20 lg:px-0 lg:py-28">
        <p className="text-muted-foreground mb-4 text-[11px] font-semibold tracking-[0.16em]">
          <span className="text-brand mr-2">DOCS</span>{" "}
          {mintlifyReady ? "MINTLIFY" : "PREVIEW PLACEHOLDER"}
        </p>
        <h1 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-bold tracking-[-0.03em]">
          {title}
        </h1>
        <p className="text-muted-foreground mt-4 text-sm leading-relaxed">
          {mintlifyReady ? (
            <>
              Full documentation is hosted at{" "}
              <a href={DOCS_BASE} className="text-brand font-semibold hover:underline">
                {DOCS_BASE}
              </a>
              .
            </>
          ) : (
            <>
              This page is a stand-in until Mintlify is connected. Set{" "}
              <code className="text-foreground font-mono text-[12px]">NEXT_PUBLIC_DOCS_URL</code> to
              your Mintlify site and resource links will point there automatically.
            </>
          )}
        </p>

        {!mintlifyReady && path === "api/reference" && apiReferenceUrl().startsWith("http") ? (
          <p className="mt-6 text-sm">
            The generated API reference is live now:{" "}
            <a href={apiReferenceUrl()} className="text-brand font-semibold hover:underline" data-cy="docs-openapi-link">
              open the interactive OpenAPI reference
            </a>
            .
          </p>
        ) : null}

        <div className="border-border mt-10 rounded-2xl border p-6">
          <div className="flex items-start gap-3">
            <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
              <BookOpen size={16} />
            </span>
            <div>
              <p className="text-sm font-semibold">Browse related topics</p>
              <ul className="mt-4 space-y-2">
                {apiDocs.map((doc) => (
                  <li key={doc.href}>
                    <Link
                      href={doc.href}
                      className="text-muted-foreground hover:text-brand inline-flex items-center gap-1.5 text-sm transition-colors"
                    >
                      {doc.title} <ArrowRight size={12} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="brand">
            <Link href="/resources">
              Back to resources <ArrowRight size={14} />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contact">
              Talk to our team <ArrowUpRight size={14} />
            </Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
