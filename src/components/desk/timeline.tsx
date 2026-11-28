import { Bot, MessageCircle, Settings2, User, UserRound, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { describeTrace, type ScreenPop, type ThreadMessage, type TimelineEvent } from "@/lib/desk";
import { formatClock } from "@/lib/format";

const DESK_FOOTER =
  "Live speech-to-text isn’t shown in the desk yet. Listen on the call; what the AI already did is listed here and on the right.";

/**
 * Zone 2: the source of truth for the interaction, newest at the bottom. Shared by the desk (voice and
 * messaging threads, SPACE-12/17) and the studio Try it panel (STUDIO-14, CMP-18).
 */
export function Timeline({
  events,
  pop,
  startedAt,
  messages,
  title = "Timeline",
  emptyText = "The conversation timeline appears here once you accept an offer.",
  footer,
  dataCy = "desk-timeline",
  className,
}: {
  events: TimelineEvent[];
  pop: ScreenPop | null;
  startedAt: number | null;
  /** Messaging channels: the thread interleaved with system events (SPACE-17). */
  messages?: ThreadMessage[];
  title?: string;
  emptyText?: ReactNode;
  /** Omitted: the desk note (hidden for message threads). `null`: no footer. */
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
  const thread = (messages ?? []).map((message) => ({
    id: `msg-${message.id}`,
    kind: (message.direction === "inbound" ? "customer" : "reply") as "customer" | "reply",
    text: message.body,
    at: message.created_at ? new Date(message.created_at).getTime() : 0,
  }));
  const items = messages ? [...aiSteps, ...[...thread, ...events].sort((a, b) => a.at - b.at)] : [...aiSteps, ...events];
  const footerContent = footer === undefined ? (messages ? null : DESK_FOOTER) : footer;

  return (
    <section data-cy={dataCy} aria-label="Conversation timeline" className={className ?? "bg-card flex min-h-80 flex-col rounded-xl border"}>
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
      </header>
      <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {items.length === 0 ? (
          <li className="text-muted-foreground text-sm">{emptyText}</li>
        ) : (
          items.map((item) => {
            const kind = item.kind as string;
            return (
              <li
                key={item.id}
                data-kind={kind}
                data-cy={kind === "customer" || kind === "reply" ? "thread-message" : undefined}
                className="flex items-start gap-3 text-sm"
              >
                <span className="bg-muted text-muted-foreground mt-0.5 grid size-6 shrink-0 place-items-center rounded-full">
                  {kind === "ai" || kind === "agent" ? (
                    <Bot size={13} />
                  ) : kind === "tool" ? (
                    <Wrench size={13} />
                  ) : kind === "customer" ? (
                    <UserRound size={13} />
                  ) : kind === "caller" ? (
                    <User size={13} />
                  ) : kind === "reply" ? (
                    <MessageCircle size={13} />
                  ) : (
                    <Settings2 size={13} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block whitespace-pre-wrap">{item.text.charAt(0).toUpperCase() + item.text.slice(1)}</span>
                  {"detail" in item && item.detail ? (
                    <pre className="bg-muted mt-1 overflow-x-auto rounded-md p-2 font-mono text-2xs">{item.detail}</pre>
                  ) : null}
                  <span className="text-muted-foreground text-xs">
                    {kind === "ai"
                      ? "AI agent"
                      : kind === "agent"
                        ? "Agent"
                        : kind === "caller"
                          ? "Caller"
                          : kind === "customer"
                            ? "Customer"
                            : kind === "reply"
                              ? "You"
                              : kind === "tool"
                                ? "Tool"
                                : "System"}
                    {item.at && startedAt ? ` · ${formatClock(Math.max(0, Math.floor((item.at - startedAt) / 1000)))}` : ""}
                  </span>
                </span>
              </li>
            );
          })
        )}
      </ol>
      {footerContent ? <footer className="text-muted-foreground border-t px-4 py-2 text-xs">{footerContent}</footer> : null}
    </section>
  );
}
