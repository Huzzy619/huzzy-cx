import { Bot, MessageCircle, Settings2, UserRound, Wrench } from "lucide-react";

import { describeTrace, type ScreenPop, type ThreadMessage, type TimelineEvent } from "@/lib/desk";
import { formatClock } from "@/lib/format";

/** Zone 2: the source of truth for the interaction, newest at the bottom. */
export function Timeline({
  events,
  pop,
  startedAt,
  messages,
}: {
  events: TimelineEvent[];
  pop: ScreenPop | null;
  startedAt: number | null;
  /** Messaging channels: the thread interleaved with system events (SPACE-17). */
  messages?: ThreadMessage[];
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
  return (
    <section data-cy="desk-timeline" aria-label="Conversation timeline" className="bg-card flex min-h-80 flex-col rounded-xl border">
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">Timeline</h2>
      </header>
      <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {items.length === 0 ? (
          <li className="text-muted-foreground text-sm">The conversation timeline appears here once you accept an offer.</li>
        ) : (
          items.map((item) => (
            <li key={item.id} data-cy={item.kind === "customer" || item.kind === "reply" ? "thread-message" : undefined} className="flex items-start gap-3 text-sm">
              <span className="bg-muted text-muted-foreground mt-0.5 grid size-6 shrink-0 place-items-center rounded-full">
                {item.kind === "ai" ? <Bot size={13} /> : item.kind === "tool" ? <Wrench size={13} /> : item.kind === "customer" ? <UserRound size={13} /> : item.kind === "reply" ? <MessageCircle size={13} /> : <Settings2 size={13} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block">{item.text.charAt(0).toUpperCase() + item.text.slice(1)}</span>
                <span className="text-muted-foreground text-xs">
                  {item.kind === "ai" ? "AI agent" : item.kind === "tool" ? "Tool" : item.kind === "customer" ? "Customer" : item.kind === "reply" ? "You" : "System"}
                  {item.at && startedAt ? ` · ${formatClock(Math.max(0, Math.floor((item.at - startedAt) / 1000)))}` : ""}
                </span>
              </span>
            </li>
          ))
        )}
      </ol>
      {messages ? null : (
        <footer className="text-muted-foreground border-t px-4 py-2 text-xs">
          Live speech-to-text isn’t shown in the desk yet. Listen on the call; what the AI already did is listed here and on the right.
        </footer>
      )}
    </section>
  );
}
