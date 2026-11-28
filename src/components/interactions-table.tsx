"use client";

import { Globe, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect } from "react";

import { SampleBadge } from "@/components/activation/sample";
import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { Badge } from "@/components/ui/badge";
import { formatDuration, formatDateTime, humanize, timeAgo } from "@/lib/format";
import {
  CHANNEL_LABEL,
  interactionSeconds,
  type InteractionRow,
} from "@/lib/interactions";
import { onReconnect, subscribe } from "@/lib/realtime";
import { useServerList } from "@/lib/use-server-list";

const CHANNEL_ICON: Record<string, typeof Phone> = {
  voice: Phone,
  whatsapp: MessageCircle,
  webchat: Globe,
};

type InteractionsTableProps = {
  customerId?: string;
  /** Server view filter: mine · all · escalated · simulations. */
  view?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  hideCustomer?: boolean;
};

/** One interactions table for Activity, History and customer timelines. Page state lives in the URL. */
export function InteractionsTable(props: InteractionsTableProps) {
  return (
    <Suspense>
      <InteractionsTableInner {...props} />
    </Suspense>
  );
}

function InteractionsTableInner({
  customerId,
  view,
  emptyTitle = "No interactions yet",
  emptyDescription = "Interactions appear here when a customer calls or messages a connected channel, or when you run a Simulation test.",
  hideCustomer = false,
}: InteractionsTableProps) {
  const filters = new URLSearchParams();
  if (customerId) filters.set("customer_id", customerId);
  if (view && view !== "all") filters.set("view", view);
  const path = filters.toString() ? `/interactions?${filters.toString()}` : "/interactions";
  const list = useServerList<InteractionRow>(path, {
    pageSize: 25,
    errorMessage: "Could not load interactions. Try again in a moment.",
  });
  // Rows update in place when a conversation changes (INS-04); bursts are coalesced.
  const { reload } = list;
  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(reload, 400);
    };
    const off = subscribe("interaction.updated", refresh);
    const offReconnect = onReconnect(refresh);
    return () => {
      off();
      offReconnect();
      window.clearTimeout(timer);
    };
  }, [reload]);

  return (
    <ListShell
      rows={list.rows}
      server={{
        total: list.total,
        page: list.page,
        pageSize: list.pageSize,
        query: list.query,
        onPageChange: list.setPage,
        onQueryChange: list.setQuery,
        noun: list.total === 1 ? "conversation" : "conversations",
      }}
      loading={list.loading}
      error={list.error}
      rowHref={(row) => `/app/interactions/${row.id}`}
      searchPlaceholder="Search this page by customer, channel or outcome…"
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      columns={[
        {
          key: "when",
          header: "When",
          searchValue: (row) => `${row.started_at ?? ""}`,
          cell: (row) => (
            <span title={formatDateTime(row.started_at)}>
              <span className="block">{timeAgo(row.started_at)}</span>
              <span className="text-muted-foreground block text-xs">{formatDateTime(row.started_at)}</span>
            </span>
          ),
        },
        ...(hideCustomer
          ? []
          : [
              {
                key: "customer",
                header: "Customer",
                searchValue: (row: InteractionRow) => row.customer?.display_name ?? "",
                cell: (row: InteractionRow) =>
                  row.customer ? (
                    <Link
                      href={`/app/customers/${row.customer.id}`}
                      className="hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {row.customer.display_name}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">Unknown caller</span>
                  ),
              },
            ]),
        {
          key: "channel",
          header: "Channel",
          searchValue: (row) => CHANNEL_LABEL[row.channel] ?? row.channel,
          cell: (row) => {
            const Icon = CHANNEL_ICON[row.channel] ?? MessageCircle;
            return (
              <span className="inline-flex items-center gap-1.5">
                <Icon size={14} className="text-muted-foreground" />
                {CHANNEL_LABEL[row.channel] ?? humanize(row.channel)}
                <span className="text-muted-foreground text-xs">· {humanize(row.direction)}</span>
              </span>
            );
          },
        },
        { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
        {
          key: "duration",
          header: "Duration",
          cell: (row) => <span className="tabular-nums">{formatDuration(interactionSeconds(row))}</span>,
        },
        {
          key: "outcome",
          header: "Outcome",
          searchValue: (row) => row.disposition_code ?? "",
          cell: (row) => (row.disposition_code ? humanize(row.disposition_code) : "—"),
        },
        {
          key: "source",
          header: "Source",
          cell: (row) =>
            row.is_sample ? (
              <SampleBadge />
            ) : row.is_simulation ? (
              <Badge variant="secondary">Simulation</Badge>
            ) : (
              <span className="text-muted-foreground text-sm">Live</span>
            ),
        },
      ]}
    />
  );
}
