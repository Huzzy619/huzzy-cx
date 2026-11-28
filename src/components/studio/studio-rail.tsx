"use client";

import { BarChart3, Bot, History, Layers, Mic, Settings2, Sparkles, Wrench, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type StudioSection = "core" | "tools" | "recording" | "speech" | "subagents" | "advanced" | "performance" | "versions";
export type SectionState = "complete" | "warning" | "error" | "empty";

const CONFIG: { key: StudioSection; label: string; icon: LucideIcon }[] = [
  { key: "core", label: "Core", icon: Sparkles },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "recording", label: "Recording", icon: Mic },
  { key: "speech", label: "Speech", icon: Bot },
  { key: "subagents", label: "Sub-agents", icon: Layers },
  { key: "advanced", label: "Advanced", icon: Settings2 },
];
const INSIGHT: { key: StudioSection; label: string; icon: LucideIcon }[] = [
  { key: "performance", label: "Performance", icon: BarChart3 },
  { key: "versions", label: "Versions", icon: History },
];

const DOT: Record<SectionState, string> = {
  complete: "bg-verified",
  warning: "bg-degraded",
  error: "bg-critical",
  empty: "border border-muted-foreground/60",
};
const DOT_LABEL: Record<SectionState, string> = {
  complete: "complete",
  warning: "has warnings",
  error: "needs attention",
  empty: "not set up",
};

/** STUDIO-12: section rail with completion/error dots; Performance and Versions below a divider. */
export function StudioRail({
  active,
  onSelect,
  states,
}: {
  active: StudioSection;
  onSelect: (section: StudioSection) => void;
  states: Partial<Record<StudioSection, SectionState>>;
}) {
  const item = ({ key, label, icon: Icon }: (typeof CONFIG)[number]) => {
    const state = states[key];
    return (
      <li key={key}>
        <button
          type="button"
          data-cy={`studio-rail-${key}`}
          data-state={state}
          aria-current={active === key ? "page" : undefined}
          onClick={() => onSelect(key)}
          className={cn(
            "hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
            active === key && "bg-muted font-medium",
          )}
        >
          <Icon size={14} className="text-muted-foreground shrink-0" aria-hidden />
          <span className="flex-1">{label}</span>
          {state ? (
            <span className={cn("size-2 shrink-0 rounded-full", DOT[state])} aria-label={DOT_LABEL[state]} role="img" />
          ) : null}
        </button>
      </li>
    );
  };
  return (
    <nav data-cy="studio-rail" aria-label="Agent sections" className="bg-card rounded-xl border p-2 lg:self-start">
      <ul className="space-y-0.5">{CONFIG.map(item)}</ul>
      <hr className="my-2" />
      <ul className="space-y-0.5">{INSIGHT.map(item)}</ul>
    </nav>
  );
}
