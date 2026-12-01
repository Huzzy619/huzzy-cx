"use client";

import { createDrawable, stagger, utils } from "animejs";
import { AlertTriangle, Check, CircleDot, FileSpreadsheet, GitBranch, Megaphone } from "lucide-react";

import { beat, hideAtStart, pop, swap, useScene } from "@/components/marketing/anime/use-scene";
import { Row, SceneFrame, Swap } from "@/components/marketing/scenes/frame";
import { cn } from "@/lib/utils";

/* Agent Studio: a lint warning appears and clears after an edit (S30). */
export function StudioScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2200 });
    const [dot] = $("[data-anim=greeting-dot]");
    beat(tl, root, "warning", 0);
    tl.set(dot, { scale: 1 }, 0);
    swap(tl, $("[data-anim=lint-before]"), $("[data-anim=lint-after]"), 2600);
    swap(tl, $("[data-anim=greet-before]"), $("[data-anim=greet-after]"), 2400);
    swap(tl, $("[data-anim=save-before]"), $("[data-anim=save-after]"), 2800);
    swap(tl, $("[data-anim=gdot-before]"), $("[data-anim=gdot-after]"), 2600);
    tl.add(dot, { scale: [1, 1.6, 1], duration: 420 }, 2600);
    beat(tl, root, "clear", 2600);
    return tl;
  });

  const sections = ["Instructions", "Greeting", "Tools", "Escalation", "Tests"];
  return (
    <SceneFrame
      ref={ref}
      cy="scene-studio"
      title="Agent Studio · Card support agent"
      icon={GitBranch}
      story="Illustration: the studio flags a greeting that runs too long. After a shorter greeting is typed, the check passes and the draft saves."
    >
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <ul className="space-y-1 text-xs">
          {sections.map((s) => (
            <li
              key={s}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5",
                s === "Greeting" ? "bg-white/10 text-white" : "text-white/70",
              )}
            >
              {s === "Greeting" ? (
                <span data-anim="greeting-dot" className="grid">
                  <Swap
                    anim="gdot"
                    before={<span className="bg-brand block size-1.5 rounded-full" />}
                    after={<span className="bg-verified block size-1.5 rounded-full" />}
                  />
                </span>
              ) : (
                <span className="bg-verified size-1.5 rounded-full" />
              )}
              {s}
            </li>
          ))}
        </ul>
        <div className="space-y-2 text-xs">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-white/85">
            <Swap
              anim="greet"
              before={
                <>
                  &ldquo;Good afternoon and thank you for calling. Before we begin, I&apos;ll need to
                  confirm a few details about your account&hellip;&rdquo;
                </>
              }
              after={<>&ldquo;Hi, this is Kora from Card Support. How can I help?&rdquo;</>}
            />
          </div>
          <Swap
            anim="lint"
            before={
              <span className="flex items-center gap-1.5 text-white/85">
                <AlertTriangle size={13} className="text-brand-text" /> Greeting runs past 15 s
              </span>
            }
            after={
              <span className="flex items-center gap-1.5 text-white/85">
                <Check size={13} className="text-verified" /> All checks pass
              </span>
            }
          />
          <Swap
            anim="save"
            before={<span className="text-white/60">Editing…</span>}
            after={<span className="text-white/60">Saved · 1 change ahead of v7</span>}
          />
        </div>
      </div>
    </SceneFrame>
  );
}

/* Workflow canvas: a real run's path is painted node by node (S20). */
const NODES = [
  { label: "Call arrives", x: 4, y: 10 },
  { label: "Verify caller", x: 4, y: 42 },
  { label: "Card agent", x: 4, y: 74 },
  { label: "Approval", x: 56, y: 58 },
  { label: "Human desk", x: 56, y: 90, off: true },
];

export function WorkflowScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2000 });
    const paths = createDrawable($("[data-anim=run-edge]"));
    const lit = $("[data-anim=run-node]");
    tl.set(paths, { draw: "0 0" }, 0);
    tl.set(lit, { opacity: 0 }, 0);
    beat(tl, root, "start", 0);
    lit.forEach((node, i) => {
      const at = 200 + i * 900;
      tl.add(node, { opacity: [0, 1], duration: 300 }, at);
      if (paths[i]) tl.add(paths[i], { draw: ["0 0", "0 1"], duration: 600, ease: "inOutQuad" }, at + 300);
    });
    beat(tl, root, "done", 200 + lit.length * 900);
    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-workflow"
      title="Workflow · Card incidents · v4 live"
      icon={GitBranch}
      story="Illustration: a workflow canvas lights up the path one real call took, from arrival through verification and the card agent to an approval."
    >
      <div className="relative h-52">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none">
          <path data-anim="run-edge" d="M22 16 V36" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path data-anim="run-edge" d="M22 48 V68" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path data-anim="run-edge" d="M42 76 L56 62" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M42 80 L56 90" stroke="currentColor" className="text-white/25" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        </svg>
        {NODES.map((n) => (
          <span
            key={n.label}
            className="absolute w-[38%] -translate-y-1/2 overflow-hidden rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white/80"
            style={{ left: `${n.x}%`, top: `${n.y}%` }}
          >
            {!n.off ? (
              <span data-anim="run-node" className="border-brand/60 bg-brand/20 absolute inset-0 rounded-lg border" />
            ) : null}
            <span className="relative">{n.label}</span>
          </span>
        ))}
      </div>
    </SceneFrame>
  );
}

/* Automatic quality grading (S29). */
const DIMS = [
  { name: "Accuracy", score: 92 },
  { name: "Empathy & tone", score: 84 },
  { name: "Greeting & ID&V", score: 100 },
  { name: "Policy compliance", score: 96 },
  { name: "Understanding need", score: 78 },
];

export function QualityScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2600 });
    const bars = $("[data-anim=qbar]");
    const nums = $("[data-anim=qnum]");
    tl.set(bars, { scaleX: 0 }, 0);
    beat(tl, root, "grading", 0);
    tl.add(bars, { scaleX: [0, 1], duration: 900, delay: stagger(160), ease: "outCubic" }, 200);
    nums.forEach((el, i) =>
      tl.add(
        el,
        { innerHTML: [0, Number(el.dataset.value)], modifier: utils.round(0), duration: 900, ease: "outCubic" },
        200 + i * 160,
      ),
    );
    beat(tl, root, "graded", 1900);
    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-quality"
      title="Quality review · Service rubric"
      icon={CircleDot}
      story="Illustration: a conversation is graded on five dimensions: accuracy, empathy and tone, greeting and ID&V, policy compliance, and understanding the need."
    >
      <ul className="space-y-2.5">
        {DIMS.map((d) => (
          <li key={d.name}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-white/80">{d.name}</span>
              <span data-anim="qnum" data-value={d.score} className="font-mono text-white/70 tabular-nums">
                {d.score}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10">
              <div className="h-full origin-left" style={{ width: `${d.score}%` }}>
                <div data-anim="qbar" className="bg-brand h-full origin-left rounded-full" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SceneFrame>
  );
}

/* Campaign audience import (S32). */
const IMPORT = [
  { label: "Invalid numbers", n: 63 },
  { label: "Duplicates", n: 41 },
  { label: "Missing consent", n: 18 },
  { label: "Opted out", n: 27 },
];

export function CampaignScene() {
  const ref = useScene(({ root, $, timeline }) => {
    const tl = timeline({ loopDelay: 2400 });
    const rows = $("[data-anim=irow]");
    const [ready] = $("[data-anim=ready]");
    const [chip] = $("[data-anim=errfile]");
    hideAtStart(tl, [...rows, chip]);
    beat(tl, root, "checking", 0);
    tl.add(
      ready,
      {
        innerHTML: [0, 4812],
        modifier: (v: number) => Math.round(v).toLocaleString("en-NG"),
        duration: 1400,
        ease: "outCubic",
      },
      200,
    );
    rows.forEach((row, i) => pop(tl, row, 600 + i * 280));
    pop(tl, chip, 1900);
    beat(tl, root, "checked", 1900);
    return tl;
  });

  return (
    <SceneFrame
      ref={ref}
      cy="scene-campaign"
      title="Campaign · Payment reminders"
      icon={Megaphone}
      story="Illustration: a campaign CSV is checked. 4,812 contacts are ready to call; invalid numbers, duplicates, missing consent and opted-out contacts are set aside in an error file."
    >
      <p className="flex items-center gap-2 text-xs text-white/65">
        <FileSpreadsheet size={13} /> customers-december.csv
      </p>
      <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs text-white/65">Ready to call</p>
        <p className="font-display text-verified mt-1 text-3xl font-semibold tabular-nums">
          <span data-anim="ready">4,812</span>
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
        {IMPORT.map((r) => (
          <li key={r.label}>
            <Row anim="irow">
              <span className="text-white/80">{r.label}</span>
              <span className="text-brand-text font-mono tabular-nums">{r.n}</span>
            </Row>
          </li>
        ))}
      </ul>
      <span
        data-anim="errfile"
        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/85"
      >
        <FileSpreadsheet size={12} /> 149 rows set aside · download error file
      </span>
    </SceneFrame>
  );
}
