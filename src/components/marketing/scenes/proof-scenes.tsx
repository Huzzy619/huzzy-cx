"use client";

import { createDrawable, stagger } from "animejs";
import { Check, Ear, Headphones, Lock, Rocket, ShieldCheck, UserRound, X } from "lucide-react";

import { beat, hideAtStart, pop, shake, showStates, swap, useScene } from "@/components/marketing/anime/use-scene";
import { Row, SceneFrame, States, Swap } from "@/components/marketing/scenes/frame";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Test suite + publish gate (S31)                                     */
/* ------------------------------------------------------------------ */

const TESTS = [
  { name: "Stolen card, verified", critical: true },
  { name: "Fails ID&V twice", critical: true },
  { name: "Out-of-scope refund", critical: false },
  { name: "Wants a person", critical: true, flaky: true },
];

export function PublishGateScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2400 });
    const rows = $("[data-anim=test]");
    const passIcons = $("[data-anim=pass]");
    const [gate] = $("[data-anim=gate]");

    hideAtStart(tl, rows);
    tl.set(passIcons, { scale: 0 }, 0);

    beat(tl, root, "running", 0);
    rows.forEach((row, i) => pop(tl, row, 200 + i * 380));
    tl.add(passIcons.slice(0, 3), { scale: [0, 1], duration: 260, delay: stagger(380), ease: "outBack(2.5)" }, 450);
    // Row icon: blank → failed → fixed. Counter: running → 3 of 4 → 4 of 4. Gate: locked → blocked → publish.
    showStates(tl, $("[data-anim=row-icon]"), [[1, 1650], [2, 4200]]);
    showStates(tl, $("[data-anim=count]"), [[1, 2000], [2, 4300]]);
    showStates(tl, $("[data-anim=gate-state]"), [[1, 2000], [2, 4800]]);
    beat(tl, root, "blocked", 2000);
    shake(tl, gate, 2500);
    beat(tl, root, "fixed", 4200);
    tl.add(gate, { scale: [1, 1.06, 1], duration: 420, ease: "outQuad" }, 4800);

    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-publish-gate"
      title="Card support agent · Test suite"
      icon={ShieldCheck}
      story="Illustration: a test suite runs against a draft agent. A critical test fails, so publishing is locked. After the fix every test passes and the draft can go live."
    >
      <div className="mb-3 flex items-center justify-between text-xs text-white/65">
        <span>Draft v8</span>
        <States
          anim="count"
          states={[
            <span key="run">Running…</span>,
            <span key="fail" className="text-brand-text font-semibold">3 of 4 passed</span>,
            <span key="pass" className="text-verified font-semibold">4 of 4 passed</span>,
          ]}
        />
      </div>
      <ul className="space-y-1.5">
        {TESTS.map((t) => (
          <li key={t.name}>
            <Row anim="test">
              <span className="flex min-w-0 items-center gap-2">
                {t.flaky ? (
                  <States
                    anim="row-icon"
                    states={[
                      <span key="none" className="block size-3.5" />,
                      <X key="fail" size={14} className="text-brand-text" />,
                      <Check key="pass" size={14} className="text-verified" />,
                    ]}
                  />
                ) : (
                  <span data-anim="pass" className="grid">
                    <Check size={14} className="text-verified" />
                  </span>
                )}
                <span className="truncate text-white/85">{t.name}</span>
              </span>
              {t.critical ? (
                <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white/75">
                  Critical
                </span>
              ) : null}
            </Row>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <span
          data-anim="gate"
          className="inline-flex text-sm font-semibold"
        >
          <States
            anim="gate-state"
            className="justify-items-end"
            states={[
              <span key="locked" className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-white/75">
                <Lock size={14} /> Publish
              </span>,
              <span key="blocked" className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-white/85">
                <Lock size={14} className="text-brand-text" /> Critical test failed
              </span>,
              <span key="live" className="bg-brand text-on-brand inline-flex items-center gap-2 rounded-lg px-3.5 py-2">
                <Rocket size={14} /> Publish v8
              </span>,
            ]}
          />
        </span>
      </div>
    </SceneFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Live intervention: who hears whom (S26)                             */
/* ------------------------------------------------------------------ */

const MODES = [
  { key: "monitor", label: "Monitor", caption: "You listen. Nobody hears you." },
  { key: "whisper", label: "Whisper", caption: "Only Ama hears you." },
  { key: "barge", label: "Barge", caption: "Everyone hears you." },
  { key: "takeover", label: "Take over", caption: "The call is yours now." },
] as const;

export function InterventionScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 1800 });
    const [toAgent] = createDrawable($("[data-anim=to-agent]"));
    const [toCustomer] = createDrawable($("[data-anim=to-customer]"));
    const [base] = $("[data-anim=base]");
    const [agent] = $("[data-anim=agent-node]");
    const [you] = $("[data-anim=you-node]");
    const pills = $("[data-anim=mode-pill]");
    const captions = $("[data-anim=caption]");

    // Opening frame: Monitor.
    tl.set([toAgent, toCustomer], { draw: "0 0" }, 0);
    tl.set(base, { opacity: 1 }, 0);
    tl.set(agent, { opacity: 1, scale: 1 }, 0);
    tl.set(you, { scale: 1 }, 0);
    tl.set(pills, { opacity: 0 }, 0);
    tl.set(captions, { visibility: "hidden" }, 0);

    const show = (i: number, at: number) => {
      beat(tl, root, MODES[i].key, at);
      tl.set(pills, { opacity: 0 }, at);
      tl.add(pills[i], { opacity: [0, 1], duration: 240 }, at);
      tl.set(captions, { visibility: "hidden" }, at);
      pop(tl, captions[i], at, { y: 4 });
    };

    show(0, 100);
    show(1, 2300);
    tl.add(toAgent, { draw: ["0 0", "0 1"], duration: 700, ease: "inOutQuad" }, 2400);
    show(2, 4600);
    tl.add(toCustomer, { draw: ["0 0", "0 1"], duration: 700, ease: "inOutQuad" }, 4700);
    show(3, 6900);
    tl.add(toAgent, { draw: ["0 1", "1 1"], duration: 500, ease: "inQuad" }, 7000);
    tl.add(agent, { opacity: [1, 0.35], scale: [1, 0.85], duration: 500 }, 7000);
    tl.add(base, { opacity: [1, 0.2], duration: 500 }, 7000);
    tl.add(you, { scale: [1, 1.15], duration: 500, ease: "outBack(2)" }, 7100);

    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-intervention"
      title="Live call · Card team"
      icon={Headphones}
      story="Illustration: a supervisor joins a live call. In Monitor nobody hears them, in Whisper only the agent hears them, in Barge everyone hears them, and in Take over the call becomes theirs."
    >
      <div className="flex flex-wrap gap-1.5">
        {MODES.map((m, i) => (
          <span
            key={m.key}
            className="relative rounded-md border border-white/15 px-2.5 py-1 text-xs font-medium text-white/80"
          >
            <span
              data-anim="mode-pill"
              className={cn(
                "bg-brand/25 ring-brand absolute inset-0 rounded-md ring-1",
                i === MODES.length - 1 ? "opacity-100" : "opacity-0",
              )}
            />
            <span className="relative">{m.label}</span>
          </span>
        ))}
      </div>

      <div className="relative mx-auto mt-4 aspect-[300/170] w-full max-w-md">
        <svg viewBox="0 0 300 170" className="absolute inset-0 h-full w-full" fill="none">
          <line data-anim="base" x1="48" y1="44" x2="252" y2="44" stroke="currentColor" className="text-white/25 opacity-20" strokeWidth="2" strokeDasharray="5 5" />
          <line data-anim="to-agent" x1="150" y1="134" x2="252" y2="44" className="stroke-brand" strokeWidth="3" strokeLinecap="round" />
          <line data-anim="to-customer" x1="150" y1="134" x2="48" y2="44" className="stroke-brand" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <Node className="left-[16%] top-[26%]" label="Customer" icon={UserRound} />
        <Node anim="agent-node" className="left-[84%] top-[26%] opacity-35" label="Ama" icon={Headphones} />
        <Node anim="you-node" className="left-1/2 top-[79%]" label="You" icon={Ear} brand />
      </div>

      <div className="mt-2 grid text-center text-sm font-medium">
        {MODES.map((m, i) => (
          <span
            key={m.key}
            data-anim="caption"
            className={cn("[grid-area:1/1]", i === MODES.length - 1 ? "visible" : "invisible")}
          >
            {m.caption}
          </span>
        ))}
      </div>
    </SceneFrame>
  );
}

function Node({
  label,
  icon: Icon,
  className,
  anim,
  brand = false,
}: {
  label: string;
  icon: typeof Ear;
  className?: string;
  anim?: string;
  brand?: boolean;
}) {
  return (
    <span
      data-anim={anim}
      className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1", className)}
    >
      <span
        className={cn(
          "grid size-10 place-items-center rounded-full border",
          brand ? "bg-brand text-on-brand border-transparent" : "border-white/20 bg-[#1a272e] text-white/85",
        )}
      >
        <Icon size={17} />
      </span>
      <span className="text-xs text-white/80">{label}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Four-eyes approval (S11)                                            */
/* ------------------------------------------------------------------ */

export function ApprovalScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2400 });
    const [amaBtn] = $("[data-anim=ama-btn]");
    const [tundeBtn] = $("[data-anim=tunde-btn]");
    const [tundeRow] = $("[data-anim=tunde-row]");
    const [card] = $("[data-anim=amount]");

    hideAtStart(tl, tundeRow);
    beat(tl, root, "requested", 0);
    tl.add(amaBtn, { scale: [1, 0.92, 1], duration: 260 }, 1000);
    beat(tl, root, "blocked", 1250);
    swap(tl, $("[data-anim=ama-before]"), $("[data-anim=ama-after]"), 1250);
    shake(tl, amaBtn, 1300);

    pop(tl, tundeRow, 2600, { y: 10 });
    tl.add(tundeBtn, { scale: [1, 0.92, 1], duration: 260 }, 3700);
    beat(tl, root, "approved", 3950);
    swap(tl, $("[data-anim=tunde-before]"), $("[data-anim=tunde-after]"), 3950);
    swap(tl, $("[data-anim=status-before]"), $("[data-anim=status-after]"), 4050);
    tl.add(card, { scale: [1, 1.04, 1], duration: 420 }, 4050);

    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-approval"
      title="Approval · Reverse transfer"
      icon={Lock}
      story="Illustration: a ₦250,000 reversal waits for approval. The agent who raised it tries to approve and is blocked. A finance approver approves it instead."
    >
      <div data-anim="amount" className="flex items-baseline justify-between">
        <p className="font-display text-2xl font-semibold tracking-tight">₦250,000</p>
        <Swap
          anim="status"
          before={<span className="rounded bg-white/10 px-2 py-0.5 text-xs text-white/80">Waiting</span>}
          after={
            <span className="bg-verified/20 text-verified inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold">
              <Check size={12} /> Approved
            </span>
          }
        />
      </div>
      <p className="mt-1 text-xs text-white/65">Reversal requested on a verified call</p>

      <div className="mt-4 space-y-2">
        <Row>
          <span className="flex items-center gap-2 text-white/85">
            <UserRound size={14} /> Ama · raised it
          </span>
          <span data-anim="ama-btn" className="text-xs">
            <Swap
              anim="ama"
              before={<span className="rounded-md border border-white/20 px-2.5 py-1 text-white/85">Approve</span>}
              after={
                <span className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-white/75">
                  <Lock size={11} /> Not allowed
                </span>
              }
            />
          </span>
        </Row>
        <Row anim="tunde-row">
          <span className="flex items-center gap-2 text-white/85">
            <UserRound size={14} /> Tunde · Finance
          </span>
          <span data-anim="tunde-btn" className="text-xs">
            <Swap
              anim="tunde"
              before={<span className="bg-brand text-on-brand rounded-md px-2.5 py-1 font-semibold">Approve</span>}
              after={
                <span className="text-verified inline-flex items-center gap-1 px-2.5 py-1 font-semibold">
                  <Check size={12} /> Approved
                </span>
              }
            />
          </span>
        </Row>
      </div>
    </SceneFrame>
  );
}
