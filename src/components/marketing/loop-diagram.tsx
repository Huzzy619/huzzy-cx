"use client";

import { createScope, createTimeline, onScroll } from "animejs";
import { Eye, FlaskConical, PhoneCall, Sparkles, Wrench } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Build → Test → Run → Oversee → Improve, drawn as the visitor scrolls (anime.js onScroll sync).
 * Server markup is the finished diagram; reduced motion keeps it that way.
 */
const STAGES = [
  { step: "Build", caption: "Start from a template", icon: Wrench },
  { step: "Test", caption: "Prove it before launch", icon: FlaskConical },
  { step: "Run", caption: "Voice and WhatsApp", icon: PhoneCall },
  { step: "Oversee", caption: "Step in live", icon: Eye },
  { step: "Improve", caption: "Learn from every call", icon: Sparkles },
];

export function LoopDiagram() {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-anim=loop-node]"));
    const mark = (progress: number) =>
      nodes.forEach((n, i) => {
        n.dataset.lit = String(progress >= i / (nodes.length - 1) - 0.02);
      });

    const scope = createScope({ root: ref }).add(() => {
      const tl = createTimeline({
        autoplay: reduced
          ? false
          : onScroll({
              target: root,
              enter: { target: "top", container: "bottom" },
              leave: { target: "center", container: "center" },
              sync: 0.35,
            }),
        onUpdate: (self) => mark(self.progress),
      });
      const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-anim=loop-line]"));
      const glows = Array.from(root.querySelectorAll<HTMLElement>("[data-anim=loop-glow]"));
      const icons = Array.from(root.querySelectorAll<HTMLElement>("[data-anim=loop-icon]"));

      tl.add(lines, { scaleX: [0, 1], scaleY: [0, 1], duration: 1000, ease: "linear" }, 0);
      glows.forEach((g, i) => {
        const at = (i / (glows.length - 1)) * 1000;
        tl.add(g, { opacity: [0, 1], scale: [0.6, 1], duration: 140, ease: "outBack(2)" }, Math.max(0, at - 70));
        tl.add(icons[i], { rotate: [-12, 0], scale: [0.8, 1], duration: 160 }, Math.max(0, at - 70));
      });

      if (reduced) {
        tl.seek(tl.duration);
        mark(1);
        root.dataset.state = "final";
      } else {
        // Sync from the current scroll position (0 when the diagram is still below the fold).
        mark(tl.progress);
        root.dataset.state = "scroll";
      }
    });

    return () => scope.revert();
  }, []);

  return (
    <ol
      ref={ref}
      data-cy="loop-diagram"
      className="relative mt-14 grid gap-8 sm:grid-cols-5 sm:gap-4"
    >
      {/* Track + drawn line: horizontal from sm, vertical below. Lines are scaled, not faded. */}
      <span aria-hidden className="bg-border absolute top-7 right-[10%] left-[10%] hidden h-0.5 sm:block" />
      <span
        aria-hidden
        data-anim="loop-line"
        className="bg-brand absolute top-7 right-[10%] left-[10%] hidden h-0.5 origin-left sm:block"
      />
      <span aria-hidden className="bg-border absolute top-7 bottom-7 left-7 w-0.5 sm:hidden" />
      <span
        aria-hidden
        data-anim="loop-line"
        className="bg-brand absolute top-7 bottom-7 left-7 w-0.5 origin-top sm:hidden"
      />

      {STAGES.map(({ step, caption, icon: Icon }) => (
        <li
          key={step}
          data-anim="loop-node"
          data-lit="true"
          className="group relative flex items-center gap-4 sm:flex-col sm:text-center"
        >
          <span className="bg-background border-border relative grid size-14 shrink-0 place-items-center rounded-full border">
            <span data-anim="loop-glow" aria-hidden className="bg-brand absolute inset-0 rounded-full" />
            <span
              data-anim="loop-icon"
              className="text-on-brand group-data-[lit=false]:text-muted-foreground relative transition-colors"
            >
              <Icon size={22} strokeWidth={1.8} />
            </span>
          </span>
          <span>
            <span className="text-brand-text block text-xs font-semibold tracking-[0.14em] uppercase">
              {step}
            </span>
            <span className="font-display mt-1 block text-base font-semibold tracking-tight">{caption}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
