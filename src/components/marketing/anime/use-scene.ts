"use client";

import { createScope, createTimeline, type Timeline, type TimelineParams } from "animejs";
import { useEffect, useRef } from "react";

/**
 * Marketing motion (anime.js). A scene is one short story told by a timeline.
 *
 * Rules every scene follows:
 * - The server-rendered markup is the scene's final, fully explained frame. The timeline hides
 *   pieces at time 0 and brings them back, so without JS or with reduced motion the visitor sees
 *   everything.
 * - Text never fades: it "pops" (visibility + a small slide/scale). Only non-text shapes animate
 *   opacity. Half-transparent text would fail axe contrast checks and reads badly.
 * - The scene plays while on screen and pauses off screen. Reduced motion seeks to the end.
 * - The root carries data-state="playing|paused|final" for tests.
 */

export type SceneContext = {
  /** Root element of the scene. */
  root: HTMLElement;
  /** querySelectorAll within the scene root. */
  $: (selector: string) => HTMLElement[];
  reduced: boolean;
  /** A paused timeline that loops unless the visitor prefers reduced motion. */
  timeline: (params?: TimelineParams) => Timeline;
};

export type SceneBuilder = (ctx: SceneContext) => Timeline | void;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useScene<T extends HTMLElement = HTMLDivElement>(
  build: SceneBuilder,
  { threshold = 0.25 }: { threshold?: number } = {},
) {
  const ref = useRef<T>(null);
  const buildRef = useRef(build);
  buildRef.current = build;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = prefersReducedMotion();
    let tl: Timeline | undefined;

    const scope = createScope({ root: ref }).add(() => {
      tl = buildRef.current({
        root,
        reduced,
        $: (selector) => Array.from(root.querySelectorAll<HTMLElement>(selector)),
        timeline: (params) =>
          createTimeline({ loop: !reduced, loopDelay: 1400, ...params, autoplay: false }),
      }) ?? undefined;
    });

    const timeline = tl as Timeline | undefined;
    if (!timeline) return () => scope.revert();

    if (reduced) {
      timeline.seek(timeline.iterationDuration);
      root.dataset.state = "final";
      return () => scope.revert();
    }

    // Start from the opening frame; it plays once the scene is on screen.
    timeline.seek(0);
    root.dataset.state = "paused";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timeline.play();
          root.dataset.state = "playing";
        } else {
          timeline.pause();
          root.dataset.state = "paused";
        }
      },
      { threshold },
    );
    observer.observe(root);

    return () => {
      observer.disconnect();
      scope.revert();
    };
  }, [threshold]);

  return ref;
}

/** Hide targets at the start of each loop. Call first, at position 0. */
export function hideAtStart(tl: Timeline, targets: HTMLElement[] | HTMLElement) {
  const list = Array.isArray(targets) ? targets : [targets];
  if (list.length) tl.set(list, { visibility: "hidden" }, 0);
  return tl;
}

/** Bring a hidden element in: instant visibility, then a short slide and settle. No opacity. */
export function pop(
  tl: Timeline,
  target: HTMLElement | HTMLElement[] | undefined,
  position: number | string,
  { y = 8, scale = 0.96, duration = 320 }: { y?: number; scale?: number; duration?: number } = {},
) {
  if (!target || (Array.isArray(target) && !target.length)) return tl;
  tl.set(target, { visibility: "visible" }, position);
  tl.add(
    target,
    { translateY: [y, 0], scale: [scale, 1], duration, ease: "outBack(1.4)" },
    position,
  );
  return tl;
}

/** Mark a beat on the root so tests (and CSS) can follow the story. */
export function beat(tl: Timeline, root: HTMLElement, name: string, position: number | string) {
  tl.call(() => {
    root.dataset.beat = name;
  }, position);
  return tl;
}

/**
 * Two stacked states of one element (put both in a `grid` parent with `[grid-area:1/1]`).
 * The server markup shows `after` (the final frame) and hides `before` with `invisible`.
 * The timeline shows `before` from the start and swaps to `after` at `position`.
 */
export function swap(
  tl: Timeline,
  before: HTMLElement[] | HTMLElement | undefined,
  after: HTMLElement[] | HTMLElement | undefined,
  position: number | string,
) {
  if (!before || !after) return tl;
  tl.set(before, { visibility: "visible" }, 0);
  tl.set(after, { visibility: "hidden" }, 0);
  tl.set(before, { visibility: "hidden" }, position);
  return pop(tl, after, position, { y: 4, scale: 0.98, duration: 260 });
}

/** A short horizontal shake: "not allowed". */
export function shake(tl: Timeline, target: HTMLElement | undefined, position: number | string) {
  if (!target) return tl;
  return tl.add(target, { translateX: [0, -6, 6, -4, 4, 0], duration: 420, ease: "inOutSine" }, position);
}

/**
 * N stacked states of one element, as siblings (see `States` in scenes/frame.tsx). Siblings, not
 * nesting: a child set to `visibility: visible` stays visible inside a hidden parent.
 * `steps` lists [stateIndex, position]; the loop always opens on state 0.
 */
export function showStates(tl: Timeline, states: HTMLElement[], steps: Array<[number, number | string]>) {
  if (!states.length) return tl;
  tl.set(states, { visibility: "hidden" }, 0);
  tl.set(states[0], { visibility: "visible" }, 0);
  for (const [index, position] of steps) {
    tl.set(states, { visibility: "hidden" }, position);
    pop(tl, states[index], position, { y: 4, scale: 0.98, duration: 260 });
  }
  return tl;
}
