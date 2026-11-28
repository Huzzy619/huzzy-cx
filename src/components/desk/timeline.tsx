import { Bot, Settings2, User, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { describeTrace, type ScreenPop, type TimelineEvent } from "@/lib/desk";
import { formatClock } from "@/lib/format";

/** Zone 2: the source of truth for the interaction, newest at the bottom. */
export function Timeline({
  events,
  pop,
  startedAt,
  title = "Timeline",
  emptyText = "The conversation timeline appears here once you accept an offer.",
  footer = "Live speech-to-text isn’t shown in the desk yet. Listen on the call; what the AI already did is listed here and on the right.",
  dataCy = "desk-timeline",
  className,
}: {
  events: TimelineEvent[];
  pop: ScreenPop | null;
  startedAt: number | null;
  /** Shared with the studio Try it panel (STUDIO-14, CMP-18). */
  title?: string;
  emptyText?: ReactNode;
  footer?: ReactNode | null;
  dataCy?: string;
  className?: string;
}) {
  const aiSteps = (pop?.decision_trace ?? []).map((entry, index) => ({
    id: `trace-${index}`,
    kind: "ai" as const,
    text: describeTrace(entry),
    at: 0,
  }));
  const items = [...aiSteps, ...events];
  return (
    <section data-cy={dataCy} aria-label="Conversation timeline" className={className ?? "bg-card flex min-h-80 flex-col rounded-xl border"}>
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
      </header>
      <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {items.length === 0 ? (
          <li className="text-muted-foreground text-sm">{emptyText}</li>
        ) : (
          items.map((item) => (
            <li key={item.id} data-kind={item.kind} className="flex items-start gap-3 text-sm">
              <span className="bg-muted text-muted-foreground mt-0.5 grid size-6 shrink-0 place-items-center rounded-full">
                {item.kind === "ai" || item.kind === "agent" ? <Bot size={13} /> : item.kind === "tool" ? <Wrench size={13} /> : item.kind === "caller" ? <User size={13} /> : <Settings2 size={13} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block whitespace-pre-wrap">{item.text.charAt(0).toUpperCase() + item.text.slice(1)}</span>
                {"detail" in item && item.detail ? (
                  <pre className="bg-muted mt-1 overflow-x-auto rounded-md p-2 font-mono text-2xs">{item.detail}</pre>
                ) : null}
                <span className="text-muted-foreground text-xs">
                  {item.kind === "ai" ? "AI agent" : item.kind === "agent" ? "Agent" : item.kind === "caller" ? "Caller" : item.kind === "tool" ? "Tool" : "System"}
                  {item.at && startedAt ? ` · ${formatClock(Math.max(0, Math.floor((item.at - startedAt) / 1000)))}` : ""}
                </span>
              </span>
            </li>
          ))
        )}
      </ol>
      {footer ? <footer className="text-muted-foreground border-t px-4 py-2 text-xs">{footer}</footer> : null}
    </section>
  );
}
