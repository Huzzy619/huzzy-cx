import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function MarketingCta({
  title = (
    <>
      Curious what this could look like <em className="text-brand not-italic">for you?</em>
    </>
  ),
  href = "/contact",
  label = "Talk to our team",
}: {
  title?: ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <section className="border-t border-border bg-secondary/40">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-[5%] py-14 lg:flex-row lg:items-center lg:px-[7%]">
        <div>
          <p className="text-muted-foreground mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em]">
            <span className="bg-brand size-1.5 rounded-full" /> START A CONVERSATION
          </p>
          <h2 className="font-display text-[clamp(1.6rem,2.5vw,2.2rem)] font-semibold tracking-[-0.04em]">
            {title}
          </h2>
        </div>
        <Button asChild size="lg">
          <Link href={href}>
            {label} <ArrowUpRight size={16} />
          </Link>
        </Button>
      </div>
    </section>
  );
}
