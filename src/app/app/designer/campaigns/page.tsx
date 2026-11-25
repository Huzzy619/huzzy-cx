"use client";

import { Megaphone, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { ApiError, tenantPage } from "@/lib/api";

type Campaign = { id: string; name: string; status: string };

export default function CampaignsPage() {
  const [rows, setRows] = useState<Campaign[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    tenantPage<Campaign>("/campaigns")
      .then((campaigns) => {
        if (!cancelled) {
          setRows(campaigns);
          setError("");
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : "Could not load campaigns.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader
        title="Campaigns"
        eyebrow="Build & manage"
        description="Outbound calling programmes for this organisation."
        actions={
          <Button variant="brand" size="sm" asChild>
            <Link href="/app/designer/campaigns/new">
              <Plus size={16} /> New campaign
            </Link>
          </Button>
        }
      />
      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/designer/campaigns/${row.id}`}
        searchPlaceholder="Search campaigns…"
        emptyTitle="No campaigns yet"
        emptyDescription="Create an outbound programme once you have a contact centre, voice channel, and published agent."
        emptyAction={
          <Button variant="brand" size="sm" asChild>
            <Link href="/app/designer/campaigns/new">
              <Plus size={16} /> New campaign
            </Link>
          </Button>
        }
        columns={[
          {
            key: "name",
            header: "Name",
            sticky: true,
            searchValue: (row) => row.name,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <Megaphone size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            searchValue: (row) => row.status,
            cell: (row) => <StatusBadge status={row.status} />,
          },
        ]}
      />
    </main>
  );
}
