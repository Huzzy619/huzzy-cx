"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/console/list-shell";
import { ApiError, tenantApi } from "@/lib/api";
import { formatMoney, humanize } from "@/lib/format";
import { roleLabel } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";

type InteractionContext = {
  customer?: { id: string; display_name: string } | null;
  channel?: string;
  customer_verified?: boolean;
};

type Summary = { executive_summary?: string; summary?: string };

type ActionDecision = {
  approver_id: string;
  role: string;
  decision: string;
};

type ActionDetail = {
  id: string;
  status: string;
  amount: string;
  currency: string;
  code?: string;
  interaction_id?: string;
  initiator_user_id?: string | null;
  initiated_by?: string;
  required_roles?: string[];
  decisions?: ActionDecision[];
};

export default function ApprovalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [row, setRow] = useState<ActionDetail | null>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
  const [busy, setBusy] = useState(false);
  const [context, setContext] = useState<InteractionContext | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const role = useSessionStore((state) => state.principal?.role ?? "");

  useEffect(() => {
    tenantApi<ActionDetail>(`/actions/${params.id}`)
      .then((detail) => {
        setRow(detail);
        if (detail.interaction_id) {
          tenantApi<InteractionContext>(`/interactions/${detail.interaction_id}`).then(setContext).catch(() => undefined);
          tenantApi<Summary>(`/interactions/${detail.interaction_id}/summary`).then(setSummary).catch(() => undefined);
        }
      })
      .catch(() => setError("Could not load this approval."));
  }, [params.id]);

  async function decide(action: "approve" | "reject") {
    setError("");
    setBusy(true);
    try {
      await tenantApi(`/actions/${params.id}/${action}`, { method: "POST" });
      router.push("/app/supervisor/approvals");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The decision was not recorded.");
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }

  const pending = row?.status === "pending_approval";
  const requiredRoles = row?.required_roles ?? [];
  const canDecide = !requiredRoles.length || requiredRoles.includes(role);
  const needed = requiredRoles.map((r) => roleLabel(r)).join(" or ");
  const unknown = row?.status === "unknown";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Oversight · Approvals"
        title={row ? `${humanize(row.code)} · ${formatMoney(row.amount, row.currency)}` : "Approval"}
        description="Check who is asking, why, and which role must sign off. Once approved, the action is sent to your system and can’t be undone from here."
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-3">
            {row?.code || "High-risk action"}
            {row ? <StatusBadge status={row.status} /> : null}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-2xl font-semibold">
            {row ? formatMoney(row.amount, row.currency) : "Loading"}
          </p>
          {row?.required_roles?.length ? (
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs uppercase tracking-wide">
                Required roles
              </p>
              <div className="flex flex-wrap gap-1.5">
                {row.required_roles.map((role) => (
                  <Badge key={role} variant="secondary">
                    {roleLabel(role)}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
          {context?.customer ? (
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground text-xs tracking-wide uppercase">Customer</p>
              <p>
                <Link className="font-medium hover:underline" href={`/app/customers/${context.customer.id}`}>
                  {context.customer.display_name}
                </Link>{" "}
                <Badge variant={context.customer_verified ? "secondary" : "outline"}>
                  {context.customer_verified ? "Identity verified" : "Identity not verified"}
                </Badge>
              </p>
            </div>
          ) : null}
          {summary?.executive_summary || summary?.summary ? (
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground text-xs tracking-wide uppercase">What happened</p>
              <p>{summary.executive_summary || summary.summary}</p>
            </div>
          ) : null}
          {row?.interaction_id ? (
            <p className="text-sm">
              <Link className="text-brand hover:underline" href={`/app/interactions/${row.interaction_id}`}>
                Open the conversation →
              </Link>
            </p>
          ) : null}
          {row?.initiated_by ? (
            <p className="text-muted-foreground text-sm">
              Requested by {row.initiated_by === "ai" ? "the AI agent" : humanize(row.initiated_by)}
            </p>
          ) : null}
          {row?.decisions?.length ? (
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs uppercase tracking-wide">
                Decisions
              </p>
              <ul className="space-y-1 text-sm">
                {row.decisions.map((item) => (
                  <li key={`${item.approver_id}-${item.role}`}>
                    {roleLabel(item.role)}: {humanize(item.decision)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {unknown ? (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Ledger state is UNKNOWN. Reconcile before assuming success or failure — Kora will
              not blind-retry.
            </p>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {pending && !canDecide ? (
            <p role="note" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
              This needs a decision from a {needed}. You’re signed in as {roleLabel(role)}, so you can review it but not approve or reject it.
              Invite one from Settings → Team if you don’t have one yet.
            </p>
          ) : null}
          {pending ? (
            <div className="flex gap-2">
              <Button disabled={busy || !canDecide} onClick={() => setConfirm("approve")}>
                Approve
              </Button>
              <Button
                variant="outline"
                disabled={busy || !canDecide}
                onClick={() => setConfirm("reject")}
              >
                Reject
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <ActionDialog
        open={confirm === "approve"}
        title="Approve this high-risk action?"
        description={`Release ${row ? formatMoney(row.amount, row.currency) : ""} to the customer’s account once every required role has approved.`}
        consequence="Kora cannot reverse the enterprise ledger from this console. Separation of duties is enforced server-side — initiators cannot approve their own requests."
        confirmLabel="Approve"
        confirmDisabled={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => void decide("approve")}
      />
      <ActionDialog
        open={confirm === "reject"}
        title="Reject this high-risk action?"
        description="The request stops here and nothing is sent to your system."
        consequence="This decision is audited. The initiator cannot approve their own request."
        confirmLabel="Reject"
        destructive
        confirmDisabled={busy}
        onClose={() => setConfirm(null)}
        onConfirm={() => void decide("reject")}
      />
    </main>
  );
}
