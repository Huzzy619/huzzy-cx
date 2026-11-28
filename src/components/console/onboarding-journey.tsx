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
  /** Optional steps never block the operations view (FLEET-40). */
  optional?: boolean;
  /** How long the step takes, e.g. "~2 min" (ACT-04). */
  estimate?: string;
  /** Runs instead of following `href` (e.g. create a template agent, then open it). */
  action?: () => void;
  /** Disables the action while it runs. */
  busy?: boolean;
};

export function OnboardingJourney({
  title,
  description,
  steps,
  onDismiss,
}: {
  title: string;
  description: string;
  steps: OnboardingStep[];
  /** Lets the owner hide the checklist and go to the operations view (FLEET-42). */
  onDismiss?: () => void;
}) {
  const required = steps.filter((step) => !step.optional);
  const completed = required.filter((step) => step.done).length;
  const total = required.length;
  const next = required.find((step) => !step.done) ?? steps.find((step) => !step.done) ?? steps[steps.length - 1];
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const HeroIcon = next?.icon;

  return (
    <div data-cy="onboarding-checklist" className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="grid lg:grid-cols-[minmax(0,0.85fr)_1.15fr]">
        <div className="bg-foreground px-6 py-8 text-background md:px-8 md:py-10">
          <span className="bg-brand text-on-brand grid size-11 place-items-center rounded-xl">
            {HeroIcon ? <HeroIcon size={22} /> : null}
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight md:text-3xl">{title}</h2>
          <p className="mt-3 max-w-md text-sm text-background/70">{description}</p>
          <div className="mt-8 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-background/70">Setup progress</span>
              <span className="font-semibold">
                {completed} of {total} required steps
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-background/15">
              <div
                className="bg-brand h-full rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          {onDismiss ? (
            <button
              type="button"
              data-cy="onboarding-dismiss"
              onClick={onDismiss}
              className="mt-6 text-sm font-medium text-background/70 underline-offset-4 hover:text-background hover:underline"
            >
              I&rsquo;ll finish later
            </button>
          ) : null}
        </div>

        <div className="divide-y">
          {steps.map((step) => {
            const isNext = step.id === next?.id && !step.done;
            return (
              <div
                key={step.id}
                data-cy={`onboarding-step-${step.id}`}
                data-done={step.done ? "true" : "false"}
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
                        ? "border-verified/60 bg-verified-bg text-verified"
                        : isNext
                          ? "border-brand/40 bg-brand/10 text-brand-text"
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
                      {step.optional ? (
                        <span className="text-muted-foreground ml-2 text-xs font-medium">Optional</span>
                      ) : null}
                    </p>
                    <p className="text-muted-foreground text-sm">{step.description}</p>
                    {step.estimate && !step.done ? (
                      <p className="text-muted-foreground mt-1 text-xs" data-cy={`step-estimate-${step.id}`}>
                        {step.estimate}
                      </p>
                    ) : null}
                    {step.note && !step.done ? (
                      <p className="mt-1 text-xs font-medium text-degraded">{step.note}</p>
                    ) : null}
                  </div>
                </div>
                {isNext && step.action ? (
                  <Button
                    variant="brand"
                    size="sm"
                    data-cy={`step-action-${step.id}`}
                    disabled={step.busy}
                    onClick={step.action}
                    className="shrink-0 self-start sm:self-center"
                  >
                    {step.busy ? "Setting up…" : "Continue"} <ArrowRight size={14} />
                  </Button>
                ) : isNext ? (
                  <Button variant="brand" size="sm" asChild className="shrink-0 self-start sm:self-center">
                    <Link href={step.href} data-cy={`step-action-${step.id}`}>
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
