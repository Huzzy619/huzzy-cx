"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { tenantPage } from "@/lib/api";
import { formatMoney, humanize, timeAgo } from "@/lib/format";
import { loadInteractions, type InteractionRow } from "@/lib/interactions";

type ActionRow = {
  id: string;
  code: string;
  amount: string;
  currency: string;
  status: string;
  interaction_id?: string;
  created_at?: string;
};

const OPEN = new Set(["pending_approval", "unknown", "executing", "approved"]);

export default function ApprovalsPage() {
  const [rows, setRows] = useState<ActionRow[]>([]);
  const [interactions, setInteractions] = useState<InteractionRow[]>([]);
  const [tab, setTab] = useState<"open" | "decided">("open");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([tenantPage<ActionRow>("/actions?page_size=100"), loadInteractions().catch(() => [] as InteractionRow[])])
      .then(([a, i]) => {
        setRows([...a].sort((x, y) => (y.created_at ?? "").localeCompare(x.created_at ?? "")));
        setInteractions(i);
      })
      .catch(() => setError("Could not load approvals. Try again in a moment."))
      .finally(() => setLoading(false));
  }, []);

  const customerFor = useMemo(() => {
    const map = new Map(interactions.map((row) => [row.id, row.customer?.display_name]));
    return (row: ActionRow) => (row.interaction_id ? map.get(row.interaction_id) : undefined);
  }, [interactions]);

  const open = rows.filter((row) => OPEN.has(row.status));
  const decided = rows.filter((row) => !OPEN.has(row.status));
  const visible = tab === "open" ? open : decided;

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Oversight"
        title="Approvals"
        description="When an AI agent wants to do something risky, like refunding money, it asks here first. A supervisor (and finance, for larger amounts) approves or rejects before anything reaches your bank."
      />
      <ListShell
        rows={visible}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/supervisor/approvals/${row.id}`}
        searchPlaceholder="Search by action, customer or amount…"
        emptyTitle={tab === "open" ? "Nothing waiting for you" : "No decided requests yet"}
        emptyDescription={
          tab === "open"
            ? "New requests appear here the moment an agent asks for approval. Each one shows the customer, the amount and who must sign off."
            : "Approved and rejected requests are kept here as an audit trail."
        }
        toolbar={
          <div className="flex gap-1" role="tablist" aria-label="Approval state">
            <Button role="tab" aria-selected={tab === "open"} size="sm" variant={tab === "open" ? "default" : "outline"} onClick={() => setTab("open")}>
              Needs decision{open.length ? ` (${open.length})` : ""}
            </Button>
            <Button role="tab" aria-selected={tab === "decided"} size="sm" variant={tab === "decided" ? "default" : "outline"} onClick={() => setTab("decided")}>
              Decided{decided.length ? ` (${decided.length})` : ""}
            </Button>
          </div>
        }
        columns={[
          {
            key: "code",
            header: "Request",
            sticky: true,
            searchValue: (row) => `${row.code} ${customerFor(row) ?? ""} ${row.amount}`,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={14} className="text-muted-foreground" />
                {humanize(row.code)}
              </span>
            ),
          },
          { key: "amount", header: "Amount", cell: (row) => <span className="font-medium tabular-nums">{formatMoney(row.amount, row.currency)}</span> },
          { key: "customer", header: "Customer", cell: (row) => customerFor(row) ?? <span className="text-muted-foreground">—</span> },
          { key: "age", header: "Requested", cell: (row) => timeAgo(row.created_at) },
          { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
        ]}
      />
    </main>
  );
}
