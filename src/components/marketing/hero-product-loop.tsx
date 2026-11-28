"use client";

import { ArrowRightLeft, Check, FlaskConical, Phone, PlayCircle, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * ACT-50: the landing hero shows the product working, built from the console's own pieces rather
 * than a video: a call handled by the AI agent, an escalation arriving with full context, and the
 * replay. It loops every few seconds; with reduced motion it holds still and lets the visitor step.
 */
const SCENES = ["call", "escalation", "replay"] as const;
type Scene = (typeof SCENES)[number];
const LABEL: Record<Scene, string> = { call: "AI call", escalation: "Escalation", replay: "Replay" };
const STEP_MS = 4200;

export function HeroProductLoop() {
  const [scene, setScene] = useState<Scene>("call");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => {
      setScene((current) => SCENES[(SCENES.indexOf(current) + 1) % SCENES.length]);
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return (
    <div className="flex h-full flex-col" data-cy="hero-product-loop" data-scene={scene}>
      <div className="flex h-11 items-center gap-2 border-b border-white/10 px-4">
        <span className="size-2 rounded-full bg-white/20" />
        <span className="size-2 rounded-full bg-white/20" />
        <span className="size-2 rounded-full bg-white/20" />
        <div className="pointer-events-auto ml-3 flex gap-1" role="tablist" aria-label="Product scenes">
          {SCENES.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={scene === key}
              onClick={() => setScene(key)}
              className={cn(
                "rounded-md px-2 py-0.5 text-xs transition-colors",
                scene === key ? "bg-white/15 text-white" : "text-white/45 hover:text-white/80",
              )}
            >
              {LABEL[key]}
            </button>
          ))}
        </div>
        <span className="ml-auto flex items-center gap-1 text-xs text-white/45">
          <FlaskConical size={12} aria-hidden /> Illustration
        </span>
      </div>

      <div key={scene} className="min-h-0 flex-1 p-5">
        {scene === "call" ? <CallScene animate={!reduced} /> : scene === "escalation" ? <EscalationScene /> : <ReplayScene />}
      </div>
    </div>
  );
}

function Line({ who, children }: { who: "customer" | "agent"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
        who === "customer" ? "rounded-tl-md bg-white/8 text-white/80" : "ml-auto rounded-tr-md bg-brand/20 text-white",
      )}
    >
      {children}
    </div>
  );
}

function CallScene({ animate }: { animate: boolean }) {
  return (
    <div className="grid h-full gap-4 sm:grid-cols-[1.3fr_1fr]">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-white/50">
          <Phone size={13} aria-hidden /> Inbound call · Card support agent
        </div>
        <Line who="customer">My card was stolen an hour ago. Can you block it?</Line>
        <Line who="agent">I&apos;m sorry. Let me verify it&apos;s you first: what are the last four digits?</Line>
        <Line who="customer">4471.</Line>
      </div>
      <div className="flex flex-col gap-2">
        <div className="mb-2 flex h-12 items-end justify-center gap-1">
          {Array.from({ length: 20 }).map((_, i) => (
            <span
              key={i}
              className={cn("w-1 origin-bottom rounded-full bg-brand/80", animate && "animate-wave-live")}
              style={{ height: `${14 + ((i * 37) % 30)}px`, animationDelay: `${(i % 8) * 0.08}s` }}
            />
          ))}
        </div>
        <Step done label="Verify caller" />
        <Step done label="Look up recent transactions" />
        <Step label="Hand off to card team" active />
      </div>
    </div>
  );
}

function Step({ label, done = false, active = false }: { label: string; done?: boolean; active?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded-xl border px-3 py-2 text-sm",
        active ? "border-brand/40 bg-brand/15 text-white" : "border-white/10 bg-white/5 text-white/70",
      )}
    >
      {label}
      {done ? <Check size={14} className="text-verified" aria-hidden /> : null}
    </div>
  );
}

function EscalationScene() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-brand text-on-brand">Offer · Card team</Badge>
        <Badge variant="outline" className="border-white/20 text-white/80">
          <ShieldCheck aria-hidden /> Caller verified
        </Badge>
        <span className="text-xs text-white/50">waiting 0:12</span>
      </div>
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/80">
        <p className="text-xs font-semibold tracking-wide text-white/50 uppercase">Why it was handed over</p>
        <p className="mt-1">Customer asked to block a stolen card; blocking needs a person.</p>
        <p className="mt-3 text-xs font-semibold tracking-wide text-white/50 uppercase">What the AI already did</p>
        <ul className="mt-1 space-y-1">
          <li className="flex items-center gap-2"><Check size={13} className="text-verified" aria-hidden /> Verified the caller (card ending 4471)</li>
          <li className="flex items-center gap-2"><Check size={13} className="text-verified" aria-hidden /> Found two unrecognised transactions today</li>
        </ul>
      </div>
      <div className="flex gap-2">
        <span className="bg-brand text-on-brand inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium">
          <UserRound size={14} aria-hidden /> Accept
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/70">
          <ArrowRightLeft size={14} aria-hidden /> Transfer
        </span>
      </div>
    </div>
  );
}

function ReplayScene() {
  const marks = [
    { at: "0:00", text: "Conversation started", tone: "text-white/60" },
    { at: "0:21", text: "Caller verified", tone: "text-verified" },
    { at: "0:48", text: "Transaction lookup", tone: "text-verified" },
    { at: "1:05", text: "Handed to card team", tone: "text-brand-text" },
    { at: "1:17", text: "Ama took over", tone: "text-white/80" },
  ];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-white/80">
        <PlayCircle size={16} aria-hidden /> Replay · 3:42
      </div>
      <div className="relative h-2 rounded-full bg-white/10">
        <div className="bg-brand absolute inset-y-0 left-0 w-[38%] rounded-full" />
      </div>
      <ol className="space-y-1.5 text-sm">
        {marks.map((mark) => (
          <li key={mark.at} className="flex gap-3">
            <span className="w-10 font-mono text-xs text-white/40 tabular-nums">{mark.at}</span>
            <span className={mark.tone}>{mark.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
