"use client";

import { useCallback, useEffect, useState } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { FormSection } from "@/components/console/form-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, tenantApi } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/format";
import { formatValue, gateReasons, percent, type AgentPerformance, type DiffChange, type DiffResult, type GateReason, type VersionRow } from "@/lib/studio";
import { cn } from "@/lib/utils";

/** STUDIO-41: field-by-field changes; prompt-like fields line by line. */
export function DiffView({ changes, empty = "No differences." }: { changes: DiffChange[]; empty?: string }) {
  if (!changes.length) return <p className="text-muted-foreground text-sm">{empty}</p>;
  return (
    <ul data-cy="version-diff" className="space-y-3">
      {changes.map((change) => (
        <li key={change.field} data-cy="diff-field" data-field={change.field} className="rounded-lg border">
          <p className="flex items-center justify-between gap-2 border-b px-3 py-1.5 text-sm font-medium">
            {change.label}
            <span className="text-muted-foreground text-xs font-normal">{humanize(change.kind)}</span>
          </p>
          {change.lines ? (
            <pre className="overflow-x-auto p-2 font-mono text-xs">
              {change.lines.map((line, index) => (
                <div
                  key={index}
                  data-cy={`diff-line-${line.op}`}
                  className={cn(
                    "px-1 whitespace-pre-wrap",
                    line.op === "add" && "bg-verified-bg text-verified",
                    line.op === "remove" && "bg-critical-bg text-critical line-through",
                  )}
                >
                  {line.op === "add" ? "+ " : line.op === "remove" ? "− " : "  "}
                  {line.text}
                </div>
              ))}
            </pre>
          ) : (
            <div className="grid gap-1 px-3 py-2 text-xs sm:grid-cols-2">
              <span className="text-critical break-all">
                <span className="text-muted-foreground">Before: </span>
                {formatValue(change.before)}
              </span>
              <span className="text-verified break-all">
                <span className="text-muted-foreground">After: </span>
                {formatValue(change.after)}
              </span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * STUDIO-40–42: every published version with who/when, its suite result and live performance; a diff of
 * any two; and rollback as a new version, after confirmation and through the suite gate.
 */
export function VersionsView({ agentId, onRolledBack }: { agentId: string; onRolledBack: () => void }) {
  const [rows, setRows] = useState<VersionRow[] | null>(null);
  const [perf, setPerf] = useState<AgentPerformance | null>(null);
  const [error, setError] = useState("");
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [diff, setDiff] = useState<DiffResult | null>(null);
  const [diffError, setDiffError] = useState("");
  const [target, setTarget] = useState<VersionRow | null>(null);
  const [ack, setAck] = useState("");
  const [reasons, setReasons] = useState<GateReason[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await tenantApi<VersionRow[]>(`/voice-agents/${agentId}/versions`);
      setRows(list);
      setError("");
      const published = list.filter((row) => row.status === "published");
      if (published.length >= 2) {
        setLeft((current) => current || String(published[1].version));
        setRight((current) => current || String(published[0].version));
      } else if (published.length === 1 && list.some((row) => row.status === "draft")) {
        setLeft((current) => current || "live");
        setRight((current) => current || "draft");
      }
    } catch {
      setError("Couldn’t load the versions.");
    }
    tenantApi<AgentPerformance>(`/analytics/agents/${agentId}`)
      .then(setPerf)
      .catch(() => setPerf(null));
  }, [agentId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!left || !right || left === right) {
      setDiff(null);
      return;
    }
    let cancelled = false;
    tenantApi<DiffResult>(`/voice-agents/${agentId}/versions/${left}/diff/${right}`)
      .then((result) => !cancelled && (setDiff(result), setDiffError("")))
      .catch((caught) => !cancelled && setDiffError(caught instanceof ApiError ? caught.message : "Couldn’t load the diff."));
    return () => {
      cancelled = true;
    };
  }, [agentId, left, right]);

  async function rollback() {
    const chosen = target;
    if (!chosen) return;
    setBusy(true);
    setReasons([]);
    try {
      const created = await tenantApi<{ version: number }>(`/voice-agents/${agentId}/rollback`, {
        method: "POST",
        body: JSON.stringify({ version: String(chosen.version), acknowledgement: ack }),
      });
      setNotice(`v${created.version} is live with v${chosen.version}’s settings.`);
      setTarget(null);
      setAck("");
      await load();
      onRolledBack();
    } catch (caught) {
      const gate = caught instanceof ApiError ? gateReasons(caught.body) : [];
      setReasons(gate.length ? gate : [{ code: "error", message: caught instanceof ApiError ? caught.message : "Rollback failed." }]);
      // Reopen with the reasons (the dialog closes on confirm).
      setTarget(chosen);
    } finally {
      setBusy(false);
    }
  }

  const options = [
    ...(rows?.some((row) => row.status === "draft") ? [{ value: "draft", label: "Draft" }] : []),
    ...(rows ?? []).filter((row) => row.status === "published").map((row) => ({ value: String(row.version), label: `v${row.version}${row.is_live ? " (live)" : ""}` })),
  ];
  const perfByVersion = new Map((perf?.versions ?? []).map((row) => [row.version, row]));

  return (
    <FormSection id="sec-versions" title="Versions" description="Who published what, how each version did, and what changed.">
      {notice ? <p className="text-verified text-sm" role="status">{notice}</p> : null}
      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}
        </p>
      ) : !rows ? (
        <Skeleton className="h-24" />
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing saved yet.</p>
      ) : (
        <ul data-cy="versions-list" className="divide-y rounded-lg border">
          {rows.map((row) => {
            const stats = perfByVersion.get(row.version);
            return (
              <li key={row.id} data-cy="version-row" data-version={row.version} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-medium">
                    {row.status === "draft" ? "Draft" : `v${row.version}`}
                    {row.is_live ? <Badge>Live</Badge> : null}
                    {row.source_version ? <span className="text-muted-foreground text-xs font-normal">rollback of v{row.source_version}</span> : null}
                  </span>
                  <span className="text-muted-foreground block text-xs">
                    {row.published_at ? `${formatDateTime(row.published_at)}${row.published_by ? ` · ${row.published_by}` : ""}` : "Not published"}
                    {" · "}
                    {row.suite ? `Suite ${row.suite.passed}/${row.suite.total}` : "No suite run"}
                    {stats ? ` · Resolution ${percent(stats.ai_resolved_rate)} · Escalation ${percent(stats.escalated_rate)}` : ""}
                  </span>
                </span>
                {row.status === "published" && !row.is_live ? (
                  <Button size="sm" variant="outline" data-cy="version-rollback" onClick={() => (setTarget(row), setReasons([]), setAck(""))}>
                    Roll back to v{row.version}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {options.length >= 2 ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Compare</span>
            <select aria-label="From version" data-cy="diff-from" className="h-8 rounded-md border px-2" value={left} onChange={(event) => setLeft(event.target.value)}>
              <option value="">Choose…</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span>with</span>
            <select aria-label="To version" data-cy="diff-to" className="h-8 rounded-md border px-2" value={right} onChange={(event) => setRight(event.target.value)}>
              <option value="">Choose…</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {diffError ? <p role="alert" className="text-critical text-sm">{diffError}</p> : diff ? <DiffView changes={diff.changes} /> : null}
        </div>
      ) : null}

      <ActionDialog
        open={Boolean(target)}
        title={`Roll back to v${target?.version ?? ""}?`}
        description={`This publishes v${target?.version ?? ""}’s settings as a new version. Your draft is kept.`}
        consequence="New sessions use the new version. Sessions already in progress keep the version they started with."
        confirmLabel="Confirm rollback"
        onConfirm={() => void rollback()}
        onClose={() => setTarget(null)}
        confirmDisabled={busy}
      >
        {reasons.length ? (
          <div data-cy="gate-reasons" role="alert" className="space-y-1 text-sm">
            {reasons.map((reason) => (
              <p key={reason.code} className="text-critical">
                {reason.message}
              </p>
            ))}
            {reasons.some((reason) => reason.code === "acknowledgement_required") ? (
              <Input aria-label="Type PUBLISH to confirm" placeholder="Type PUBLISH" value={ack} onChange={(event) => setAck(event.target.value)} />
            ) : null}
          </div>
        ) : null}
      </ActionDialog>
    </FormSection>
  );
}
