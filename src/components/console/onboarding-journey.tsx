import { ArrowRight, Check, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type OnboardingStep = {
  id: string;
  /** Shown when the step can't be completed yet, e.g. "Needs a paid plan". */
  note?: string;
  title: string;
  description: string;
  href: string;
  done: boolean;
  icon: LucideIcon;
};

export function OnboardingJourney({
  title,
  description,
  steps,
}: {
  title: string;
  description: string;
  steps: OnboardingStep[];
}) {
  const completed = steps.filter((step) => step.done).length;
  const total = steps.length;
  const next = steps.find((step) => !step.done) ?? steps[steps.length - 1];
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const HeroIcon = next?.icon;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="grid lg:grid-cols-[minmax(0,0.85fr)_1.15fr]">
        <div className="bg-foreground px-6 py-8 text-background md:px-8 md:py-10">
          <span className="bg-brand text-primary grid size-11 place-items-center rounded-xl">
            {HeroIcon ? <HeroIcon size={22} /> : null}
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
          <p className="mt-3 max-w-md text-sm text-background/70">{description}</p>
          <div className="mt-8 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-background/70">Setup progress</span>
              <span className="font-semibold">
                {completed} of {total} completed
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-background/15">
              <div
                className="bg-brand h-full rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="divide-y">
          {steps.map((step) => {
            const isNext = step.id === next?.id && !step.done;
            return (
              <div
                key={step.id}
                className={cn(
                  "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
                  isNext && "bg-brand/5",
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border text-sm",
                      step.done
                        ? "border-emerald-400/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : isNext
                          ? "border-brand/40 bg-brand/10 text-brand"
                          : "text-muted-foreground",
                    )}
                  >
                    {step.done ? <Check size={14} /> : <step.icon size={14} />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        step.done && "text-muted-foreground",
                      )}
                    >
                      {step.title}
                    </p>
                    <p className="text-muted-foreground text-sm">{step.description}</p>
                    {step.note && !step.done ? (
                      <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">{step.note}</p>
                    ) : null}
                  </div>
                </div>
                {isNext ? (
                  <Button variant="brand" size="sm" asChild className="shrink-0 self-start sm:self-center">
                    <Link href={step.href}>
                      Continue <ArrowRight size={14} />
                    </Link>
                  </Button>
                ) : step.done ? (
                  <Button variant="ghost" size="sm" asChild className="shrink-0 self-start sm:self-center">
                    <Link href={step.href}>View</Link>
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
