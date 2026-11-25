import { ShieldAlert, ShieldCheck, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { handoffReason, type InteractionContext, type ScreenPop } from "@/lib/desk";
import { formatClock, humanize } from "@/lib/format";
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
      <aside data-cy="desk-identity" aria-label="Customer" className="bg-card rounded-2xl border p-4">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Customer</h2>
        <p className="text-muted-foreground mt-3 text-sm">
          Accept an offer to see who is calling, whether their identity is verified, and why the AI handed over.
        </p>
      </aside>
    );
  }
  const name = context?.customer?.display_name || pop.customer_ref || pop.from_number || "Unknown caller";
  return (
    <aside data-cy="desk-identity" aria-label="Customer" className="bg-card space-y-4 rounded-2xl border p-4">
      <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Customer</h2>
      <div className="flex items-center gap-3">
        <span className="bg-brand/10 text-brand grid size-11 shrink-0 place-items-center rounded-full">
          <UserRound size={20} />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          {pop.from_number ? <p className="text-muted-foreground text-xs tabular-nums">{pop.from_number}</p> : null}
        </div>
      </div>

      <div
        data-cy="desk-verification"
        className={
          pop.customer_verified
            ? "flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-200"
            : "flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200"
        }
      >
        {pop.customer_verified ? <ShieldCheck size={16} className="mt-0.5 shrink-0" /> : <ShieldAlert size={16} className="mt-0.5 shrink-0" />}
        <span>
          <b>{pop.customer_verified ? "Identity verified" : "Identity not verified"}</b>
          <span className="block text-xs opacity-80">
            {pop.customer_verified ? "The AI cleared this caller before handing over." : "Verify before sharing account details or approving actions."}
          </span>
        </span>
      </div>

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
          {handoffReason(pop.decision_trace)}
        </p>
      </div>
      {context?.status ? <Badge variant="outline">{humanize(context.status)}</Badge> : null}
    </aside>
  );
}
