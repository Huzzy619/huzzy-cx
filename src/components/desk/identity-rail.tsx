import { ShieldAlert, ShieldCheck, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { handoffReason, VERIFICATION_LABEL, type InteractionContext, type ScreenPop } from "@/lib/desk";
import { formatClock, formatDate, humanize } from "@/lib/format";
import { CHANNEL_LABEL } from "@/lib/interactions";

/** Zone 1: who is this, are they verified, why a person is needed. */
export function IdentityRail({
  pop,
  context,
  queueName,
  waitedSeconds,
}: {
  pop: ScreenPop | null;
  context: InteractionContext | null;
  queueName?: string;
  waitedSeconds?: number | null;
}) {
  if (!pop) {
    return (
      <aside data-cy="desk-identity" aria-label="Customer" className="bg-card rounded-xl border p-4">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Customer</h2>
        <p className="text-muted-foreground mt-3 text-sm">
          Accept an offer to see who is calling, whether their identity is verified, and why the AI handed over.
        </p>
      </aside>
    );
  }
  const name = context?.customer?.display_name || pop.customer_ref || pop.from_number || "Unknown caller";
  return (
    <aside data-cy="desk-identity" aria-label="Customer" className="bg-card space-y-4 rounded-xl border p-4">
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Customer</h2>
      <div className="flex items-center gap-3">
        <span className="bg-brand/10 text-brand-text grid size-11 shrink-0 place-items-center rounded-full">
          <UserRound size={20} />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          {pop.from_number ? <p className="text-muted-foreground text-xs tabular-nums">{pop.from_number}</p> : null}
        </div>
      </div>

      {(() => {
        // Four states (INT-33): only "cleared" is green; unknown is never shown as verified.
        const state = pop.verification_state ?? (pop.customer_verified ? "cleared" : "unknown");
        const tone =
          state === "cleared"
            ? "border-verified/30 bg-verified-bg text-verified"
            : state === "failed"
              ? "border-critical/30 bg-critical-bg text-critical"
              : "border-degraded/40 bg-degraded-bg text-degraded";
        const hint = {
          cleared: "The AI cleared this caller before handing over.",
          pending: "A verification check is in progress. Don’t share account details yet.",
          failed: "Verification failed. Don’t share account details or approve actions.",
          unknown: "Not verified yet. Verify before sharing account details or approving actions.",
        }[state];
        return (
          <div data-cy="desk-verification" className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${tone}`}>
            {state === "cleared" ? <ShieldCheck size={16} className="mt-0.5 shrink-0" /> : <ShieldAlert size={16} className="mt-0.5 shrink-0" />}
            <span>
              <b>{VERIFICATION_LABEL[state]}</b>
              <span className="block text-xs opacity-80">{hint}</span>
            </span>
          </div>
        );
      })()}

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Channel</dt>
          <dd>{CHANNEL_LABEL[context?.channel ?? "voice"] ?? humanize(context?.channel)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Queue</dt>
          <dd>{queueName ?? context?.queue?.name ?? "—"}</dd>
        </div>
        {waitedSeconds != null ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Waited</dt>
            <dd className="tabular-nums">{formatClock(waitedSeconds)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="space-y-1">
        <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Why you’re here</p>
        <p data-cy="desk-handoff-reason" className="text-sm">
          {pop.handoff_reason ? pop.handoff_reason.charAt(0).toUpperCase() + pop.handoff_reason.slice(1) : handoffReason(pop.decision_trace)}
        </p>
      </div>
      {pop.recent_interactions?.length ? (
        <div className="space-y-1" data-cy="desk-recent">
          <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Recent conversations</p>
          <ul className="space-y-1 text-sm">
            {pop.recent_interactions.map((row) => (
              <li key={row.id}>
                <a href={`/app/interactions/${row.id}`} target="_blank" rel="noreferrer" className="hover:text-foreground text-muted-foreground flex justify-between gap-2">
                  <span>{CHANNEL_LABEL[row.channel] ?? humanize(row.channel)} · {row.disposition_code ? humanize(row.disposition_code) : humanize(row.status)}</span>
                  <span className="tabular-nums">{row.started_at ? formatDate(row.started_at, { year: undefined }) : "—"}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {context?.status ? <Badge variant="outline">{humanize(context.status)}</Badge> : null}
    </aside>
  );
}
