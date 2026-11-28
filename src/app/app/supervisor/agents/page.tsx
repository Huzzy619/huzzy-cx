"use client";

import { enumLabel } from "@/lib/labels";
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

type Agent = {
  id: string;
  status: string;
  preferred_delivery: string;
  max_concurrent_voice: number;
  full_name?: string;
  email?: string;
};

export default function AgentsPage() {
  const [rows, setRows] = useState<Agent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Agent>("/workforce/agents")
      .then(setRows)
      .catch(() => setError("Could not load agents."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader title="Agents" description="Escalation agents in this organisation." />
      {error ? <p className="text-sm text-critical">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Agent</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Delivery</TableHead>
            <TableHead>Voice capacity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                No agents yet. Invite a teammate with the Agent role — a desk profile is created when
                they accept.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link
                    href={`/app/supervisor/agents/${row.id}`}
                    className="hover:text-brand-text font-medium underline-offset-2 hover:underline"
                  >
                    <div>{row.full_name || "Agent"}</div>
                    <div className="text-muted-foreground text-xs font-normal">{row.email}</div>
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{enumLabel("agentStatus", row.status)}</Badge>
                </TableCell>
                <TableCell>{enumLabel("delivery", row.preferred_delivery)}</TableCell>
                <TableCell>{row.max_concurrent_voice}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
