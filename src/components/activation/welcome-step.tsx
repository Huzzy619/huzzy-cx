"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { GOALS, INDUSTRIES, saveProfile, type OnboardingProfile } from "@/lib/activation";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * ACT-01: one skippable screen after register and MFA. The answers pick the template and the
 * order of the checklist.
 */
export function WelcomeStep({ firstName, onDone }: { firstName: string; onDone: (profile: OnboardingProfile) => void }) {
  const [goal, setGoal] = useState<string>("");
  const [industry, setIndustry] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(skipped: boolean) {
    setBusy(true);
    setError("");
    try {
      onDone(
        await saveProfile(
          skipped ? { skipped: true } : { ...(goal ? { goal } : {}), ...(industry ? { industry } : {}) },
        ),
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save your answers.");
      setBusy(false);
    }
  }

  return (
    <section data-cy="welcome-step" className="bg-card mx-auto max-w-2xl space-y-6 rounded-xl border p-6 shadow-sm md:p-8">
      <div className="space-y-2">
        <span className="bg-brand text-on-brand grid size-10 place-items-center rounded-xl">
          <Sparkles size={20} aria-hidden />
        </span>
        <h2 className="text-2xl font-semibold tracking-tight">Welcome, {firstName}</h2>
        <p className="text-muted-foreground text-sm">
          Two quick questions so we can start you with the right agent. You&rsquo;ll be talking to it in a couple of minutes.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">What do you want to do first?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GOALS.map((option) => (
            <Choice key={option.key} cy={`goal-${option.key}`} selected={goal === option.key} onClick={() => setGoal(option.key)}>
              {option.label}
            </Choice>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">What industry are you in?</legend>
        <div className="flex flex-wrap gap-2">
          {INDUSTRIES.map((option) => (
            <Choice key={option.key} cy={`industry-${option.key}`} selected={industry === option.key} onClick={() => setIndustry(option.key)}>
              {option.label}
            </Choice>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" data-cy="welcome-skip" disabled={busy} onClick={() => void submit(true)}>
          Skip for now
        </Button>
        <Button type="button" variant="brand" data-cy="welcome-continue" disabled={busy || (!goal && !industry)} onClick={() => void submit(false)}>
          {busy ? "Saving…" : "Continue"}
        </Button>
      </div>
    </section>
  );
}

function Choice({ selected, onClick, children, cy }: { selected: boolean; onClick: () => void; children: React.ReactNode; cy: string }) {
  return (
    <button
      type="button"
      data-cy={cy}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
        selected ? "border-brand bg-brand/10 text-brand-text font-medium" : "hover:bg-muted/50",
      )}
    >
      {children}
    </button>
  );
}
