"use client";

import { Users } from "lucide-react";
import { Suspense, useEffect, useState } from "react";

import { ListShell } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { tenantPageWithTotal } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { InteractionRow } from "@/lib/interactions";
import { useServerList } from "@/lib/use-server-list";

type Customer = { id: string; display_name: string; external_reference: string };
type Stat = { count: number; last: string | null };

export default function CustomersPage() {
  return (
    <Suspense>
      <CustomersList />
    </Suspense>
  );
}

function CustomersList() {
  const list = useServerList<Customer>("/customers", {
    pageSize: 25,
    searchParam: "q",
    errorMessage: "Could not load customers. Try again in a moment.",
  });
  const [stats, setStats] = useState<Map<string, Stat>>(new Map());

  // Exact per-customer figures for the visible page: the server's count and newest conversation.
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      list.rows.map((customer) =>
        tenantPageWithTotal<InteractionRow>(`/interactions?customer_id=${encodeURIComponent(customer.id)}&page_size=1`)
          .then(({ items, total }) => [customer.id, { count: total, last: items[0]?.started_at ?? null }] as const)
          .catch(() => null),
      ),
    ).then((entries) => {
      if (cancelled) return;
      setStats(new Map(entries.filter((entry): entry is readonly [string, Stat] => entry !== null)));
    });
    return () => {
      cancelled = true;
    };
  }, [list.rows]);

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Customers"
        description="People who have contacted you. A customer record is created automatically the first time a known caller or contact reaches a channel, and links to every conversation they have had."
      />
      <ListShell
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        server={{
          total: list.total,
          page: list.page,
          pageSize: list.pageSize,
          query: list.query,
          onPageChange: list.setPage,
          onQueryChange: list.setQuery,
          noun: list.total === 1 ? "customer" : "customers",
          searchesServer: true,
        }}
        rowHref={(row) => `/app/customers/${row.id}`}
        searchPlaceholder="Search customers by name…"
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
            cell: (row) => <span className="tabular-nums">{stats.get(row.id)?.count ?? "—"}</span>,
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
