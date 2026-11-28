"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { FormSection } from "@/components/console/form-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, tenantApi } from "@/lib/api";
import { percent, type AgentPerformance } from "@/lib/studio";

function Tile({ label, value, cy, hint }: { label: string; value: string; cy: string; hint?: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p data-cy={cy} className="text-metric font-semibold tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-muted-foreground text-2xs">{hint}</p> : null}
    </div>
  );
}

/**
 * STUDIO-50/51: the fleet metrics filtered to this agent (last 30 days), split by version; top escalation
 * reasons link to sample conversations, each of which can be added to the suite in one step.
 */
export function PerformanceView({ agentId, onScenarioCreated }: { agentId: string; onScenarioCreated: () => void }) {
  const [data, setData] = useState<AgentPerformance | null>(null);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setError("");
    tenantApi<AgentPerformance>(`/analytics/agents/${agentId}`)
      .then(setData)
      .catch(() => setError("Couldn’t load this agent’s performance."));
  }, [agentId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addToSuite(interactionId: string) {
    try {
      await tenantApi(`/voice-agents/${agentId}/suite/scenarios/derive`, {
        method: "POST",
        body: JSON.stringify({ interaction_id: interactionId }),
      });
      setAdded((prev) => ({ ...prev, [interactionId]: "Added to the suite" }));
      onScenarioCreated();
    } catch (caught) {
      setAdded((prev) => ({ ...prev, [interactionId]: caught instanceof ApiError ? caught.message : "Couldn’t add it" }));
    }
  }

  return (
    <FormSection id="sec-performance" title="Performance" description="Last 30 days of real conversations handled by this agent.">
      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}{" "}
          <Button variant="link" size="sm" className="h-auto p-0" onClick={load}>
            Retry
          </Button>
        </p>
      ) : !data ? (
        <Skeleton className="h-32" />
      ) : (
        <div data-cy="studio-performance" className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <Tile label="Conversations" cy="perf-conversations" value={String(data.summary.conversations)} />
            <Tile label="Resolved by AI" cy="perf-resolved" value={percent(data.summary.ai_resolved_rate)} />
            <Tile label="Escalated" cy="perf-escalated" value={percent(data.summary.escalated_rate)} />
            <Tile label="Abandoned" cy="perf-abandoned" value={percent(data.summary.abandoned_rate)} />
            <Tile
              label="Cost per conversation"
              cy="perf-cost"
              value="—"
              hint="Not tracked per conversation yet"
            />
            <Tile label="Quality score" cy="perf-quality" value="—" hint="Not scored yet" />
          </div>

          <div>
            <h3 className="mb-1 text-sm font-medium">By version</h3>
            {data.versions.length === 0 ? (
              <p className="text-muted-foreground text-sm">No conversations in this period.</p>
            ) : (
              <table data-cy="perf-versions" className="w-full text-sm">
                <thead className="text-muted-foreground text-left text-xs">
                  <tr>
                    <th className="py-1 font-medium">Version</th>
                    <th className="py-1 font-medium">Conversations</th>
                    <th className="py-1 font-medium">Resolved</th>
                    <th className="py-1 font-medium">Escalated</th>
                  </tr>
                </thead>
                <tbody>
                  {data.versions.map((row) => (
                    <tr key={row.version_id} className="border-t">
                      <td className="py-1">v{row.version}</td>
                      <td className="py-1 tabular-nums">{row.conversations}</td>
                      <td className="py-1 tabular-nums">{percent(row.ai_resolved_rate)}</td>
                      <td className="py-1 tabular-nums">{percent(row.escalated_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h3 className="mb-1 text-sm font-medium">Top escalation reasons</h3>
            {data.escalation_reasons.length === 0 ? (
              <p className="text-muted-foreground text-sm">No escalations in this period.</p>
            ) : (
              <ul data-cy="perf-reasons" className="space-y-2">
                {data.escalation_reasons.map((reason) => (
                  <li key={reason.key} className="rounded-lg border p-2 text-sm">
                    <p className="flex justify-between gap-2 font-medium">
                      {reason.label}
                      <span className="tabular-nums">{reason.count}</span>
                    </p>
                    <ul className="mt-1 space-y-1">
                      {reason.interaction_ids.map((id) => (
                        <li key={id} className="flex flex-wrap items-center gap-2 text-xs">
                          <Link className="underline" href={`/app/interactions/${id}`}>
                            Replay {id.slice(0, 8)}
                          </Link>
                          {added[id] ? (
                            <span className="text-muted-foreground">{added[id]}</span>
                          ) : (
                            <Button size="sm" variant="outline" className="h-6 text-xs" data-cy="perf-add-to-suite" onClick={() => void addToSuite(id)}>
                              Add to test suite
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-1 text-sm font-medium">Tool errors</h3>
            {data.tools.length === 0 ? (
              <p className="text-muted-foreground text-sm">No tool calls in this period.</p>
            ) : (
              <ul data-cy="perf-tools" className="space-y-1 text-sm">
                {data.tools.map((tool) => (
                  <li key={tool.tool} className="flex justify-between gap-2">
                    <span className="font-mono text-xs">{tool.tool}</span>
                    <span className="tabular-nums">
                      {tool.failed}/{tool.calls} failed ({percent(tool.error_rate)})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </FormSection>
  );
}
