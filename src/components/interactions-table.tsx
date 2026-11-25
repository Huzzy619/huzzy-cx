"use client";

import { Globe, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { Badge } from "@/components/ui/badge";
import { formatDuration, formatDateTime, humanize, timeAgo } from "@/lib/format";
import {
  CHANNEL_LABEL,
  interactionSeconds,
  loadInteractions,
  type InteractionRow,
} from "@/lib/interactions";

const CHANNEL_ICON: Record<string, typeof Phone> = {
  voice: Phone,
  whatsapp: MessageCircle,
  webchat: Globe,
};

/** One interactions table for Activity, History and customer timelines. */
export function InteractionsTable({
  customerId,
  emptyTitle = "No interactions yet",
  emptyDescription = "Interactions appear here when a customer calls or messages a connected channel, or when you run a Simulation test.",
  hideCustomer = false,
}: {
  customerId?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  hideCustomer?: boolean;
}) {
  const [rows, setRows] = useState<InteractionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadInteractions(customerId)
      .then(setRows)
      .catch(() => setError("Could not load interactions. Try again in a moment."))
      .finally(() => setLoading(false));
  }, [customerId]);

  return (
    <ListShell
      rows={rows}
      loading={loading}
      error={error}
      rowHref={(row) => `/app/interactions/${row.id}`}
      searchPlaceholder="Search by customer, channel or outcome…"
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
            row.is_simulation ? <Badge variant="secondary">Simulation</Badge> : <span className="text-muted-foreground text-sm">Live</span>,
        },
      ]}
    />
  );
}
