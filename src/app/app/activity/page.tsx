"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tenantPage } from "@/lib/api";

type Interaction = {
  id: string;
  channel: string;
  direction: string;
  status: string;
  is_simulation?: boolean;
  started_at?: string | null;
  disposition_code?: string;
};

export default function ActivityPage() {
  const [rows, setRows] = useState<Interaction[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Interaction>("/interactions")
      .then(setRows)
      .catch(() => setError("Could not load activity."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader
        title="Activity"
        description="Live interactions for this organisation, including Simulation test calls."
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Source</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                No activity yet. Run a Simulation test call or take a live call.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="text-muted-foreground text-sm">
                  {row.started_at ? new Date(row.started_at).toLocaleString() : "—"}
                </TableCell>
                <TableCell>
                  <Link href={`/app/interactions/${row.id}`} className="underline">
                    {row.channel}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{row.status}</Badge>
                </TableCell>
                <TableCell>
                  {row.is_simulation ? (
                    <Badge variant="secondary">Simulation</Badge>
                  ) : (
                    <span className="text-muted-foreground text-sm">Live</span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
