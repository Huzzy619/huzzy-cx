"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tenantPage } from "@/lib/api";

type Customer = { id: string; display_name: string; external_reference: string };

export default function CustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Customer>("/customers")
      .then(setRows)
      .catch(() => setError("Could not load customers."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader title="Customers" description="People and accounts known to this organisation." />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Reference</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={2} className="text-muted-foreground">
                No customers yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.display_name}</TableCell>
                <TableCell>{row.external_reference || "—"}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
