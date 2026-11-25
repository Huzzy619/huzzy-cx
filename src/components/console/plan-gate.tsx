import { Lock } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shown when the API refuses an action because of the workspace plan (features or seats).
 * Explains what is blocked and gives a single clear way forward.
 */
export function PlanGate({
  title,
  description,
  ctaLabel = "See plans",
  className,
  compact = false,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-950 dark:text-amber-100",
        compact && "p-3 text-sm",
        className,
      )}
    >
      <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-sm opacity-90">{description}</p>
      </div>
      <Button asChild size="sm" variant="outline" className="shrink-0 bg-background">
        <Link href="/app/settings/billing">{ctaLabel}</Link>
      </Button>
    </div>
  );
}
