import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import { Brand } from "@/components/brand";

export function AuthShell({
  children,
  backHref = "/",
  backLabel = "Back to Kora CX",
}: {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <main className="bg-background relative flex min-h-svh items-center justify-center overflow-hidden px-5 py-20">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-drift absolute -top-40 left-[15%] size-[560px] rounded-full bg-[radial-gradient(circle,rgba(244,118,74,0.22)_0%,transparent_65%)] blur-2xl" />
        <div className="animate-breathe absolute right-[-8%] bottom-[-10%] size-[420px] rounded-full bg-[radial-gradient(circle,rgba(244,118,74,0.14)_0%,transparent_70%)] blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--border) 70%, transparent) 1px, transparent 0)",
            backgroundSize: "24px 24px",
            maskImage: "radial-gradient(ellipse 70% 60% at 50% 40%, black 10%, transparent 75%)",
          }}
        />
      </div>

      <div className="animate-reveal-up absolute inset-x-[6%] top-8 z-10 flex items-center justify-between">
        <Brand />
        <Link
          href={backHref}
          className="text-muted-foreground hover:text-foreground flex items-center gap-2 text-xs transition-colors"
        >
          <ArrowLeft size={15} /> {backLabel}
        </Link>
      </div>

      <div
        className="animate-reveal-up relative z-10 w-full max-w-[420px]"
        style={{ animationDelay: "120ms" }}
      >
        {children}
      </div>

      <p className="text-muted-foreground absolute bottom-5 z-10 font-mono text-xs">
        © 2026 Kora CX <span className="text-border mx-[7px]">·</span>{" "}
        <Link href="/legal/privacy" className="text-subtle hover:underline">
          Privacy
        </Link>{" "}
        <span className="text-border mx-[7px]">·</span>{" "}
        <Link href="/legal/terms" className="text-subtle hover:underline">
          Terms
        </Link>
      </p>
    </main>
  );
}
