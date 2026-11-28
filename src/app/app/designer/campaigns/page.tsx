"use client";

import { Megaphone, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { formatDateTime, humanize } from "@/lib/format";
import { useServerList } from "@/lib/use-server-list";

type CampaignRow = {
  id: string;
  name: string;
  status: string;
  purpose: string;
  channel: string;
  agent_name: string;
  agent_version: number | null;
  audience_size: number;
  dialled: number;
  reached: number;
  completed: number;
  failed: number;
  scheduled_start: string | null;
  scheduled_end: string | null;
  owner: string | null;
};

export default function CampaignsPage() {
  return (
    <Suspense>
      <CampaignsList />
    </Suspense>
  );
}

function schedule(row: CampaignRow): string {
  if (!row.scheduled_start && !row.scheduled_end) return "Starts when you start it";
  const start = row.scheduled_start ? formatDateTime(row.scheduled_start) : "now";
  return row.scheduled_end ? `${start} → ${formatDateTime(row.scheduled_end)}` : `From ${start}`;
}

function CampaignsList() {
  // STUDIO-60: server-paged table; search goes to the API.
  const list = useServerList<CampaignRow>("/campaigns/board", {
    pageSize: 25,
    searchParam: "q",
    errorMessage: "Could not load campaigns. Try again in a moment.",
  });
  const newButton = (
    <Button variant="brand" size="sm" asChild>
      <Link href="/app/designer/campaigns/new">
        <Plus size={16} /> New campaign
      </Link>
    </Button>
  );

  return (
    <main className="space-y-6">
      <PageHeader title="Campaigns" eyebrow="Build & manage" description="Outbound calling programmes for this organisation." actions={newButton} />
      <ListShell
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        rowHref={(row) => `/app/designer/campaigns/${row.id}`}
        searchPlaceholder="Search campaigns by name…"
        emptyTitle="No campaigns yet"
        emptyDescription="Create an outbound programme once you have a contact centre, voice channel, and published agent."
        emptyAction={newButton}
        server={{
          total: list.total,
          page: list.page,
          pageSize: list.pageSize,
          query: list.query,
          onPageChange: list.setPage,
          onQueryChange: list.setQuery,
          noun: "campaigns",
          searchesServer: true,
        }}
        columns={[
          {
            key: "name",
            header: "Name",
            sticky: true,
            cell: (row) => (
              <span className="inline-flex items-center gap-2" data-cy="campaign-row">
                <Megaphone size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          { key: "status", header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
          { key: "channel", header: "Channel", cell: (row) => (row.channel ? `Voice · ${row.channel}` : "—") },
          {
            key: "agent",
            header: "Agent",
            cell: (row) => (row.agent_name ? `${row.agent_name}${row.agent_version ? ` · v${row.agent_version}` : ""}` : "—"),
          },
          { key: "audience", header: "Audience", className: "text-right tabular-nums", cell: (row) => row.audience_size.toLocaleString() },
          {
            key: "progress",
            header: "Progress",
            cell: (row) => (
              <span className="tabular-nums" data-cy="campaign-progress">
                {row.dialled.toLocaleString()} dialled · {row.reached.toLocaleString()} reached
              </span>
            ),
          },
          {
            key: "outcomes",
            header: "Outcomes",
            cell: (row) =>
              row.dialled ? (
                <span className="tabular-nums">
                  {row.completed.toLocaleString()} completed{row.failed ? ` · ${row.failed.toLocaleString()} failed` : ""}
                </span>
              ) : (
                <span className="text-muted-foreground">No calls yet</span>
              ),
          },
          { key: "schedule", header: "Schedule", cell: (row) => schedule(row) },
          { key: "owner", header: "Owner", cell: (row) => row.owner ?? <span className="text-muted-foreground">Not recorded</span> },
          { key: "purpose", header: "Purpose", cell: (row) => humanize(row.purpose) },
        ]}
      />
    </main>
  );
}
