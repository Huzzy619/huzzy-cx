"use client";

import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import type { WorkflowDefinitionRecord } from "@/lib/workflow-types";

export default function WorkflowsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<WorkflowDefinitionRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await tenantPage<WorkflowDefinitionRecord>("/workflows/definitions"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load workflows.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createWorkflow() {
    setError("");
    try {
      const created = await tenantApi<WorkflowDefinitionRecord>("/workflows/definitions", {
        method: "POST",
        body: JSON.stringify({ name: "New workflow", channel_scope: "any" }),
      });
      router.push(`/app/designer/workflows/${created.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a workflow.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflows"
        description="Orchestrate gated tools, waits, and escalation nodes behind your agents."
        actions={
          <Button variant="brand" size="sm" onClick={() => void createWorkflow()}>
            <Plus size={16} /> New workflow
          </Button>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        BUILD & MANAGE · Workspace
      </p>
      {error ? <p className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}
      <Card className="overflow-hidden py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                {["WORKFLOW", "TRIGGER", "VERSION", "STATUS"].map((column) => (
                  <TableHead key={column} className="first:pl-4 last:pr-4">
                    {column}
                  </TableHead>
                ))}
                <TableHead className="w-8 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const href = `/app/designer/workflows/${row.id}`;
                const version = row.published_version ? `v${row.published_version}` : "—";
                const status = row.status === "active" ? "Published" : "Draft";
                return (
                  <TableRow key={row.id}>
                    <TableCell className="pl-4">
                      <Link href={href} className="font-medium hover:underline">
                        {row.name}
                      </Link>
                    </TableCell>
                    <TableCell>{row.trigger || "—"}</TableCell>
                    <TableCell>{version}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{status}</Badge>
                    </TableCell>
                    <TableCell className="pr-4">
                      <Link href={href} aria-label={`Open ${row.name}`}>
                        <ArrowRight size={14} className="text-muted-foreground" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-sm">
          {loading ? "Loading workflows…" : `${rows.length} workflow${rows.length === 1 ? "" : "s"}`}
        </CardFooter>
      </Card>
    </div>
  );
}
