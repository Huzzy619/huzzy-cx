import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const columns = [
  {
    title: "Explore",
    links: [
      ["Platform", "/product"],
      ["Voice AI", "/platform/voice-ai"],
      ["Workflows", "/platform/workflows"],
      ["Integrations", "/integrations"],
      ["Pricing", "/pricing"],
      ["Resources", "/resources"],
      ["API docs", "/docs"],
    ],
  },
  {
    title: "Solutions",
    links: [
      ["All solutions", "/solutions"],
      ["Fintech", "/solutions/fintech"],
      ["Enterprise CX ops", "/solutions/contact-centres"],
      ["Security", "/platform/security"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About Kora", "/company/about"],
      ["Talk to us", "/contact"],
      ["Book a demo", "/book-demo"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-[5%] py-16 lg:grid-cols-[1.2fr_repeat(3,1fr)] lg:gap-10 lg:px-[7%] lg:py-20">
        <div>
          <Brand />
          <p className="text-muted-foreground mt-4 max-w-[240px] text-sm leading-relaxed">
            Agentic CX: AI agents resolve the work; humans escalate and oversee.
          </p>
          <Button asChild variant="brand" size="sm" className="mt-6">
            <Link href="/contact">
              Let&apos;s talk <ArrowUpRight size={15} />
            </Link>
          </Button>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <p className="mb-4 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {column.title}
            </p>
            <ul className="flex flex-col gap-2.5">
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-foreground/80 hover:text-brand text-sm transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="text-muted-foreground mx-auto flex max-w-[1440px] flex-col gap-3 px-[5%] py-6 text-xs sm:flex-row sm:items-center sm:justify-between lg:px-[7%]">
          <span>© 2026 Kora CX</span>
          <span className="hidden md:inline">
            Thoughtful technology. Accountable outcomes.
          </span>
          <div className="flex gap-5">
            <Link href="/legal/privacy" className="hover:text-brand transition-colors">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-brand transition-colors">
              Terms
            </Link>
            <Link href="/legal/security" className="hover:text-brand transition-colors">
              Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
