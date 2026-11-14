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
  disposition_code: string;
  is_simulation?: boolean;
};

export default function HistoryPage() {
  const [rows, setRows] = useState<Interaction[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Interaction>("/interactions")
      .then(setRows)
      .catch(() => setError("Could not load interactions."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader title="History" description="Interactions recorded for this organisation." />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Channel</TableHead>
            <TableHead>Direction</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Disposition</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">
                No interactions yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link href={`/app/interactions/${row.id}`} className="underline">
                    {row.channel}
                  </Link>
                </TableCell>
                <TableCell>{row.direction}</TableCell>
                <TableCell>
                  <Badge variant="outline">{row.status}</Badge>
                </TableCell>
                <TableCell>
                  {row.is_simulation ? (
                    <Badge variant="secondary">Simulation</Badge>
                  ) : (
                    "Live"
                  )}
                </TableCell>
                <TableCell>{row.disposition_code || "—"}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
