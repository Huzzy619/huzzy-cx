"use client";

import { utils } from "animejs";

import { useScene } from "@/components/marketing/anime/use-scene";

/** True product facts only (ACT-53): each number is a shipped limit or count. */
const FACTS = [
  { value: 4, label: "ways to step into a live call" },
  { value: 5, label: "dimensions in the automatic QA score" },
  { value: 500, label: "free test runs a month" },
  { value: 2, label: "channels: voice and WhatsApp" },
];

export function FactsBand() {
  const ref = useScene(({ $, timeline }) => {
    const tl = timeline({ loop: false });
    $("[data-anim=fact]").forEach((el, i) =>
      tl.add(
        el,
        { innerHTML: [0, Number(el.dataset.value)], modifier: utils.round(0), duration: 1100, ease: "outExpo" },
        i * 120,
      ),
    );
    return tl;
  });

  return (
    <div ref={ref} data-cy="facts-band" className="grid grid-cols-2 gap-y-10 lg:grid-cols-4">
      {FACTS.map((f) => (
        <div key={f.label} className="border-border border-l pl-5">
          <p className="font-display text-brand-text text-[clamp(2.5rem,5vw,3.75rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">
            <span data-anim="fact" data-value={f.value}>
              {f.value}
            </span>
          </p>
          <p className="text-muted-foreground mt-3 max-w-[12rem] text-sm leading-snug">{f.label}</p>
        </div>
      ))}
    </div>
  );
}
