"use client";

import { stagger } from "animejs";
import { Check, Ear, Phone, ShieldCheck, UserRound } from "lucide-react";

import { beat, hideAtStart, pop, useScene } from "@/components/marketing/anime/use-scene";
import { cn } from "@/lib/utils";

/**
 * ACT-50: the hero tells one call from start to finish, built from the console's own pieces:
 * the AI agent answers and verifies, hands off with context, a supervisor whispers, and the
 * conversation is graded. The final frame (reduced motion / no JS) shows the whole story.
 */

const RAIL = [
  { key: "answer", label: "AI answers" },
  { key: "verify", label: "Verifies caller" },
  { key: "handoff", label: "Hands off" },
  { key: "whisper", label: "Supervisor whispers" },
  { key: "score", label: "Graded" },
] as const;

export function HeroStory({ cy = "hero-story" }: { cy?: string }) {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2200 });
    const lines = $("[data-anim=line]");
    const steps = $("[data-anim=step]");
    const checks = $("[data-anim=check]");
    const [handoff] = $("[data-anim=handoff]");
    const [whisper] = $("[data-anim=whisper]");
    const [score] = $("[data-anim=score]");
    const [bar] = $("[data-anim=bar]");
    const dots = $("[data-anim=dot]");

    hideAtStart(tl, [...lines, ...steps, handoff, whisper, score]);
    tl.set(checks, { scale: 0 }, 0);
    tl.set(dots, { scale: 0.4, opacity: 0.35 }, 0);
    tl.set(bar, { scaleX: 0 }, 0);

    const light = (i: number, at: number) =>
      tl.add(dots[i], { scale: [0.4, 1], opacity: [0.35, 1], duration: 380, ease: "outBack(2)" }, at);

    beat(tl, root, "answer", 0);
    light(0, 200);
    pop(tl, lines[0], 300);
    pop(tl, lines[1], 1300);
    pop(tl, lines[2], 2500);

    beat(tl, root, "verify", 3000);
    light(1, 3000);
    pop(tl, steps[0], 3100);
    tl.add(checks[0], { scale: [0, 1], duration: 300, ease: "outBack(2.5)" }, 3500);
    pop(tl, steps[1], 3900);
    tl.add(checks[1], { scale: [0, 1], duration: 300, ease: "outBack(2.5)" }, 4400);

    beat(tl, root, "handoff", 5000);
    light(2, 5000);
    pop(tl, handoff, 5100, { y: 18, scale: 0.92, duration: 460 });

    beat(tl, root, "whisper", 7000);
    light(3, 7000);
    pop(tl, whisper, 7100, { y: 12 });

    beat(tl, root, "score", 8800);
    light(4, 8800);
    pop(tl, score, 8900);
    tl.add(bar, { scaleX: [0, 0.92], duration: 900, ease: "outCubic" }, 9100);
    tl.add(dots, { scale: [1, 1.25, 1], duration: 500, delay: stagger(60) }, 10300);

    return tl;
  });

  return (
    <div ref={ref} className="flex h-full flex-col" data-cy={cy} data-beat="score">
      <p className="sr-only">
        Illustration: an AI agent answers a customer whose card was stolen, verifies them, hands the
        call to a person with the context attached, a supervisor whispers advice, and the
        conversation is graded automatically.
      </p>
      <div aria-hidden className="flex h-full flex-col">
        <div className="flex h-11 items-center gap-2 border-b border-white/10 px-4 text-xs text-white/60">
          <span className="bg-brand size-2 animate-pulse rounded-full" />
          <Phone size={13} /> Live call · Card support agent
          <span className="ml-auto">Illustration</span>
        </div>

        <div className="grid min-h-0 flex-1 gap-5 p-5 lg:grid-cols-[1fr_11rem]">
          <div className="flex min-w-0 flex-col gap-2.5">
            <Bubble who="customer">My card was stolen an hour ago. Can you block it?</Bubble>
            <Bubble who="agent">I&apos;m sorry. Let me verify it&apos;s you first: the last four digits?</Bubble>
            <Bubble who="customer">4471.</Bubble>

            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <Step>Caller verified</Step>
              <Step>2 transactions found</Step>
            </div>

            <div
              data-anim="handoff"
              className="border-brand/40 bg-brand/10 mt-1 flex items-center gap-3 rounded-xl border px-3.5 py-2.5"
            >
              <span className="bg-brand text-on-brand grid size-8 shrink-0 place-items-center rounded-full">
                <UserRound size={15} />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Ama took the call</p>
                <p className="flex items-center gap-1.5 text-xs text-white/70">
                  <ShieldCheck size={12} /> Verified · full context attached
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                data-anim="whisper"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/85"
              >
                <Ear size={12} /> Supervisor whispering to Ama
              </span>
              <span
                data-anim="score"
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-white/85"
              >
                Quality 92
                <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-white/15">
                  <span data-anim="bar" className="bg-brand absolute inset-0 origin-left scale-x-[0.92] rounded-full" />
                </span>
              </span>
            </div>
          </div>

          <ol className="hidden flex-col justify-center gap-4 border-l border-white/10 pl-5 lg:flex">
            {RAIL.map((r) => (
              <li key={r.key} className="flex items-center gap-3 text-sm text-white/75">
                <span data-anim="dot" className="bg-brand size-2.5 shrink-0 rounded-full" />
                {r.label}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function Bubble({ who, children }: { who: "customer" | "agent"; children: React.ReactNode }) {
  return (
    <div
      data-anim="line"
      className={cn(
        "max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-snug",
        who === "customer" ? "rounded-tl-md bg-white/8 text-white/85" : "ml-auto rounded-tr-md bg-brand/20 text-white",
      )}
    >
      {children}
    </div>
  );
}

function Step({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-anim="step"
      className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/85"
    >
      <span data-anim="check" className="text-verified grid place-items-center">
        <Check size={13} />
      </span>
      {children}
    </div>
  );
}
