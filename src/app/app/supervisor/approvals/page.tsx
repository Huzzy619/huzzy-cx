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

type ActionRow = {
  id: string;
  code: string;
  amount: string;
  currency: string;
  status: string;
};

export default function ApprovalsPage() {
  const [rows, setRows] = useState<ActionRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<ActionRow>("/actions")
      .then(setRows)
      .catch(() => setError("Could not load approvals."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader title="Approval queue" description="High-risk actions waiting on a decision." />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Action</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">
                No approvals yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link href={`/app/supervisor/approvals/${row.id}`} className="underline">
                    {row.code}
                  </Link>
                </TableCell>
                <TableCell>
                  {row.amount} {row.currency}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{row.status}</Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
