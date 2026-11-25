"use client";

import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ListShell } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { tenantPage } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { loadInteractions, type InteractionRow } from "@/lib/interactions";

type Customer = { id: string; display_name: string; external_reference: string };

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [interactions, setInteractions] = useState<InteractionRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      tenantPage<Customer>("/customers?page_size=100"),
      loadInteractions().catch(() => [] as InteractionRow[]),
    ])
      .then(([c, i]) => {
        setCustomers(c);
        setInteractions(i);
      })
      .catch(() => setError("Could not load customers. Try again in a moment."))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; last: string | null }>();
    for (const row of interactions) {
      const id = row.customer?.id;
      if (!id) continue;
      const entry = map.get(id) ?? { count: 0, last: null };
      entry.count += 1;
      if (!entry.last || (row.started_at && row.started_at > entry.last)) entry.last = row.started_at ?? entry.last;
      map.set(id, entry);
    }
    return map;
  }, [interactions]);

  const rows = useMemo(
    () =>
      [...customers].sort(
        (a, b) => (stats.get(b.id)?.last ?? "").localeCompare(stats.get(a.id)?.last ?? ""),
      ),
    [customers, stats],
  );

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Customers"
        description="People who have contacted you. A customer record is created automatically the first time a known caller or contact reaches a channel, and links to every conversation they have had."
      />
      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/customers/${row.id}`}
        searchPlaceholder="Search by name or reference…"
        emptyTitle="No customers yet"
        emptyDescription="Customers appear after your first call or chat. Connect a number under Settings → Telephony, bind a voice agent to it, then place a test call."
        columns={[
          {
            key: "name",
            header: "Name",
            sticky: true,
            searchValue: (row) => `${row.display_name} ${row.external_reference}`,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <Users size={14} className="text-muted-foreground" />
                {row.display_name}
              </span>
            ),
          },
          { key: "reference", header: "Reference", cell: (row) => row.external_reference || "—" },
          {
            key: "count",
            header: "Interactions",
            cell: (row) => <span className="tabular-nums">{stats.get(row.id)?.count ?? 0}</span>,
          },
          {
            key: "last",
            header: "Last contact",
            cell: (row) => timeAgo(stats.get(row.id)?.last),
          },
        ]}
      />
    </main>
  );
}
