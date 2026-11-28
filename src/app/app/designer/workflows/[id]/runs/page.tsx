"use client";

import { formatDateTime, humanize } from "@/lib/format";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import type { WorkflowDefinitionRecord, WorkflowRunRecord } from "@/lib/workflow-types";

const FINISHED = new Set(["succeeded", "failed", "rejected"]);

function runDuration(run: WorkflowRunRecord): string {
  if (!FINISHED.has(run.status) || !run.updated_at) return "";
  const seconds = Math.max(1, Math.round((Date.parse(run.updated_at) - Date.parse(run.created_at)) / 1000));
  return ` · took ${seconds}s`;
}

export default function WorkflowRunsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [definition, setDefinition] = useState<WorkflowDefinitionRecord | null>(null);
  const [runs, setRuns] = useState<WorkflowRunRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [row, history] = await Promise.all([
          tenantApi<WorkflowDefinitionRecord>(`/workflows/definitions/${id}`),
          tenantPage<WorkflowRunRecord>(`/workflows/definitions/${id}/runs`),
        ]);
        if (cancelled) return;
        setDefinition(row);
        setRuns(history);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : "Could not load runs.");
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href={`/app/designer/workflows/${id}`}>
          <ArrowLeft size={14} /> {definition?.name ?? "Workflow"}
        </Link>
      </Button>
      <PageHeader
        title="Execution history"
        description="Runs stay on the published version they started with."
      />
      {error ? <p className="text-sm text-critical">{error}</p> : null}
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="divide-y p-0">
          {runs.length === 0 ? (
            <p className="text-muted-foreground px-4 py-6 text-sm">No runs yet.</p>
          ) : (
            runs.map((run) => (
              <Link
                key={run.id}
                href={`/app/designer/workflows/${id}?run=${run.id}`}
                data-cy="run-row"
                className="hover:bg-muted/40 flex items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {formatDateTime(run.created_at)} · v{run.version}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {run.outcome ? `Outcome ${humanize(run.outcome)}` : `Phase ${humanize(run.phase)}`}
                    {runDuration(run)}
                  </p>
                </div>
                <Badge variant="outline">{humanize(run.status)}</Badge>
                <ChevronRight size={15} className="text-muted-foreground shrink-0" />
              </Link>
            ))
          )}
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-xs">
          {runs.length} run{runs.length === 1 ? "" : "s"}
        </CardFooter>
      </Card>
    </main>
  );
}
