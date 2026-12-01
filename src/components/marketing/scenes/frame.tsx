import type { LucideIcon } from "lucide-react";
import { forwardRef } from "react";

import { cn } from "@/lib/utils";

/**
 * Dark panel that frames every marketing scene. Scenes are illustrations of shipped console
 * screens (ACT-53): the frame always says so, and `story` is read to screen readers in place of
 * the animated content.
 */
export const SceneFrame = forwardRef<
  HTMLDivElement,
  {
    title: string;
    icon: LucideIcon;
    story: string;
    cy?: string;
    children: React.ReactNode;
    className?: string;
  }
>(function SceneFrame({ title, icon: Icon, story, cy, children, className }, ref) {
  return (
    <div
      ref={ref}
      data-cy={cy}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-[#121c22] text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]",
        className,
      )}
    >
      <p className="sr-only">{story}</p>
      <div aria-hidden>
        <div className="bg-brand/15 pointer-events-none absolute -top-16 -right-16 size-48 rounded-full blur-3xl" />
        <div className="relative flex h-10 items-center gap-2 border-b border-white/10 px-4 text-xs text-white/60">
          <Icon size={13} />
          <span className="font-medium">{title}</span>
          <span className="ml-auto">Illustration</span>
        </div>
        <div className="relative p-5 text-sm">{children}</div>
      </div>
    </div>
  );
});

export function Row({ children, className, anim }: { children: React.ReactNode; className?: string; anim?: string }) {
  return (
    <div
      data-anim={anim}
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Two stacked states in one place; pair with `swap()`. The server shows `after`. */
export function Swap({
  before,
  after,
  anim,
  className,
}: {
  before: React.ReactNode;
  after: React.ReactNode;
  anim: string;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      <span data-anim={`${anim}-before`} className="invisible [grid-area:1/1]">
        {before}
      </span>
      <span data-anim={`${anim}-after`} className="[grid-area:1/1]">
        {after}
      </span>
    </span>
  );
}

/** N stacked states in one place; pair with `showStates()`. The server shows the last one. */
export function States({ anim, states, className }: { anim: string; states: React.ReactNode[]; className?: string }) {
  return (
    <span className={cn("grid", className)}>
      {states.map((state, i) => (
        <span
          key={i}
          data-anim={anim}
          className={cn("[grid-area:1/1]", i === states.length - 1 ? "visible" : "invisible")}
        >
          {state}
        </span>
      ))}
    </span>
  );
}
