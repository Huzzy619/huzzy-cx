"use client";

import { Bot, CheckCircle2, ChevronDown, Trash2, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi } from "@/lib/api";
import { humanize } from "@/lib/format";
import { subscribe } from "@/lib/realtime";
import type { Assertions, Scenario, ScenarioResultRow, StudioState, SuiteRunDetail, SuiteRunSummary, SuiteUsage } from "@/lib/studio";
import { cn } from "@/lib/utils";

const list = (text: string) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const EMPTY_FORM = {
  name: "",
  persona: "",
  goal: "",
  opening: "",
  outcome: "",
  must_call: "",
  must_not_call: "",
  idv_state: "",
  max_turns: "",
  banned_phrases: "",
  critical: false,
  judge_enabled: false,
};

function usageLine(usage: SuiteUsage | null) {
  if (!usage) return null;
  const next =
    usage.next_run.credits === 0
      ? "Next run is free."
      : `Next run costs ${usage.next_run.credits} credits (${usage.next_run.paid_runs} beyond the included runs).`;
  return `${usage.text_runs_used} of ${usage.text_allowance} included text runs used this month. ${next}`;
}

/**
 * STUDIO-30–33a: the agent's test suite in the Try it panel. Scenarios, runs against the draft with
 * progress, pass/fail per scenario with the failing assertion named, the diff against live, transcripts
 * and cost. Free text runs and credit costs are shown before a run starts.
 */
export function SuitePanel({
  agentId,
  loaded,
  studio,
  ensureDraft,
  refreshKey,
}: {
  agentId: string;
  loaded: boolean;
  studio: StudioState | null;
  ensureDraft: () => Promise<string | null>;
  refreshKey: number;
}) {
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null);
  const [usage, setUsage] = useState<SuiteUsage | null>(null);
  const [run, setRun] = useState<SuiteRunDetail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [topUp, setTopUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"text" | "audio">("text");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [templates, setTemplates] = useState<{ key: string; name: string }[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  const loadRun = useCallback(
    async (runId: string) => {
      setRun(await tenantApi<SuiteRunDetail>(`/suite/runs/${runId}`));
    },
    [],
  );

  const load = useCallback(async () => {
    try {
      const [rows, quote, runs] = await Promise.all([
        tenantApi<Scenario[]>(`/voice-agents/${agentId}/suite/scenarios`),
        tenantApi<SuiteUsage>(`/voice-agents/${agentId}/suite/usage?mode=${mode}`),
        tenantApi<SuiteRunSummary[]>(`/voice-agents/${agentId}/suite-runs?limit=1`),
      ]);
      setScenarios(rows);
      setUsage(quote);
      setLoadError("");
      if (runs[0]) await loadRun(runs[0].id);
    } catch {
      setLoadError("Couldn’t load the test suite.");
    }
  }, [agentId, mode, loadRun]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  useEffect(() => {
    tenantApi<{ key: string; name: string }[]>(`/voice-agents/${agentId}/suite/templates`)
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, [agentId]);

  const running = run && (run.status === "queued" || run.status === "running");
  useEffect(() => {
    if (!run || !running) return;
    const id = run.id;
    const off = subscribe("suite_run.updated", (payload) => {
      if (payload.suite_run_id === id) void loadRun(id);
    });
    // Polling fallback when the socket is down.
    const timer = window.setInterval(() => void loadRun(id), 2000);
    return () => {
      off();
      window.clearInterval(timer);
    };
  }, [run, running, loadRun]);

  useEffect(() => {
    if (run && !running) {
      tenantApi<SuiteUsage>(`/voice-agents/${agentId}/suite/usage?mode=${mode}`).then(setUsage).catch(() => undefined);
    }
  }, [run, running, agentId, mode]);

  async function startRun() {
    setBusy(true);
    setError("");
    setTopUp(false);
    try {
      if (!(await ensureDraft())) return;
      const started = await tenantApi<{ id: string }>(`/voice-agents/${agentId}/suite-runs`, {
        method: "POST",
        body: JSON.stringify({ mode }),
      });
      await loadRun(started.id);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Couldn’t start the run.");
      setTopUp(caught instanceof ApiError && caught.status === 402);
    } finally {
      setBusy(false);
    }
  }

  async function createScenario(template?: string) {
    setError("");
    const assertions: Assertions = {
      outcome: (form.outcome || null) as Assertions["outcome"],
      must_call: list(form.must_call),
      must_not_call: list(form.must_not_call),
      idv_state: (form.idv_state || null) as Assertions["idv_state"],
      max_turns: form.max_turns ? Number(form.max_turns) : null,
      banned_phrases: list(form.banned_phrases),
    };
    try {
      await tenantApi(`/voice-agents/${agentId}/suite/scenarios`, {
        method: "POST",
        body: JSON.stringify(
          template
            ? { template }
            : {
                name: form.name,
                persona: form.persona,
                goal: form.goal,
                opening: form.opening,
                assertions,
                critical: form.critical,
                judge_enabled: form.judge_enabled,
              },
        ),
      });
      setForm(EMPTY_FORM);
      setCreating(false);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Couldn’t save the scenario.");
    }
  }

  async function patchScenario(id: string, body: Record<string, unknown>) {
    try {
      await tenantApi(`/voice-agents/${agentId}/suite/scenarios/${id}`, { method: body.delete ? "DELETE" : "PATCH", body: body.delete ? undefined : JSON.stringify(body) });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Couldn’t update the scenario.");
    }
  }

  async function exportYaml() {
    try {
      const result = await tenantApi<{ yaml: string }>(`/voice-agents/${agentId}/scenarios/export`);
      const url = URL.createObjectURL(new Blob([result.yaml], { type: "application/x-yaml" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "scenarios.yaml";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Export failed.");
    }
  }

  const currentHash = studio?.draft_hash ?? studio?.live_hash ?? null;
  const stale = run && currentHash && run.config_hash !== currentHash;
  const field = (key: keyof typeof EMPTY_FORM, label: string, placeholder = "") => (
    <div className="space-y-1">
      <Label htmlFor={`scn-${key}`} className="text-xs">
        {label}
      </Label>
      <Input
        id={`scn-${key}`}
        value={String(form[key])}
        placeholder={placeholder}
        onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))}
      />
    </div>
  );

  return (
    <section data-cy="suite-panel" aria-label="Test suite" className="space-y-3">
      {loadError ? (
        <p role="alert" className="text-critical text-sm">
          {loadError}{" "}
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => void load()}>
            Retry
          </Button>
        </p>
      ) : null}
      {error ? (
        <p role="alert" data-cy="suite-error" className="text-critical text-sm">
          {error}{" "}
          {topUp ? (
            <Link className="underline" href="/app/settings/billing">
              Top up credits
            </Link>
          ) : null}
        </p>
      ) : null}

      <div className="space-y-2 rounded-lg border p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Run suite</p>
          {run ? (
            <span data-cy="suite-summary" className={cn("text-sm font-semibold", run.failed ? "text-critical" : "text-verified")}>
              {running ? `Running ${run.completed}/${run.total}` : `${run.passed}/${run.total} passing`}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">Never run</span>
          )}
        </div>
        {running ? (
          <div data-cy="suite-progress" role="progressbar" aria-valuemin={0} aria-valuemax={run.total} aria-valuenow={run.completed} className="bg-muted h-1.5 overflow-hidden rounded-full">
            <div className="bg-brand h-full transition-all" style={{ width: `${run.total ? (run.completed / run.total) * 100 : 0}%` }} />
          </div>
        ) : null}
        {stale ? <p className="text-degraded text-xs">The draft changed since this run. Run again before publishing.</p> : null}
        <p data-cy="suite-usage" className="text-muted-foreground text-xs">
          {mode === "audio" && usage
            ? `Audio runs always use credits: ${usage.audio_run_credits} each. This run costs ${usage.next_run.credits} credits.`
            : usageLine(usage)}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Run mode"
            className="h-8 rounded-md border px-2 text-sm"
            value={mode}
            onChange={(event) => setMode(event.target.value as "text" | "audio")}
          >
            <option value="text">Text</option>
            <option value="audio">Audio (optional)</option>
          </select>
          <Button data-cy="suite-run" size="sm" disabled={!loaded || busy || Boolean(running) || !scenarios?.length} onClick={() => void startRun()}>
            {running ? "Running…" : "Run suite"}
          </Button>
        </div>
      </div>

      {run && run.results.length ? (
        <ul data-cy="suite-results" className="space-y-2">
          {run.results.map((row) => (
            <ResultRow key={row.id} row={row} open={open === row.id} onToggle={() => setOpen(open === row.id ? null : row.id)} />
          ))}
        </ul>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Scenarios {scenarios ? `(${scenarios.length})` : ""}</p>
          <div className="flex gap-1">
            <select
              aria-label="Add from template"
              className="h-8 rounded-md border px-2 text-xs"
              value=""
              onChange={(event) => event.target.value && void createScenario(event.target.value)}
            >
              <option value="">From template…</option>
              {templates.map((row) => (
                <option key={row.key} value={row.key}>
                  {row.name}
                </option>
              ))}
            </select>
            <Button data-cy="suite-new-scenario" size="sm" variant="outline" onClick={() => setCreating((value) => !value)}>
              New scenario
            </Button>
          </div>
        </div>
        {creating ? (
          <form
            data-cy="suite-scenario-form"
            className="space-y-2 rounded-lg border p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void createScenario();
            }}
          >
            {field("name", "Name")}
            <div className="space-y-1">
              <Label htmlFor="scn-persona" className="text-xs">
                Caller persona
              </Label>
              <Textarea id="scn-persona" rows={2} value={form.persona} onChange={(event) => setForm((prev) => ({ ...prev, persona: event.target.value }))} />
            </div>
            {field("goal", "Caller goal")}
            {field("opening", "Opening line")}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="scn-outcome" className="text-xs">
                  Expected outcome
                </Label>
                <select id="scn-outcome" className="h-9 w-full rounded-md border px-2 text-sm" value={form.outcome} onChange={(event) => setForm((prev) => ({ ...prev, outcome: event.target.value }))}>
                  <option value="">Any</option>
                  <option value="resolved">Resolved</option>
                  <option value="handoff">Handoff</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="scn-idv_state" className="text-xs">
                  ID&amp;V state
                </Label>
                <select id="scn-idv_state" className="h-9 w-full rounded-md border px-2 text-sm" value={form.idv_state} onChange={(event) => setForm((prev) => ({ ...prev, idv_state: event.target.value }))}>
                  <option value="">Any</option>
                  <option value="verified">Verified</option>
                  <option value="not_verified">Not verified</option>
                </select>
              </div>
            </div>
            {field("must_call", "Tools that must be called", "comma separated")}
            {field("must_not_call", "Tools that must not be called", "comma separated")}
            {field("banned_phrases", "Phrases the agent must not say", "comma separated")}
            {field("max_turns", "Turn cap", "1–10")}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.critical} onChange={(event) => setForm((prev) => ({ ...prev, critical: event.target.checked }))} />
              Critical (must pass to publish)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.judge_enabled} onChange={(event) => setForm((prev) => ({ ...prev, judge_enabled: event.target.checked }))} />
              Also ask the AI judge whether the goal was achieved
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={!form.name.trim()}>
                Save scenario
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setCreating(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
        {scenarios && scenarios.length === 0 && !creating ? (
          <p className="text-muted-foreground text-sm">No scenarios yet. Add one by hand, from a template, or with “Save as scenario” in Chat.</p>
        ) : null}
        <ul data-cy="suite-scenarios" className="divide-y rounded-lg border">
          {(scenarios ?? []).map((row) => (
            <li key={row.id} data-cy="suite-scenario" className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-medium">{row.name}</span>
                <span className="text-muted-foreground text-xs">{humanize(row.source)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <label className="flex items-center gap-1 text-xs">
                  <input type="checkbox" checked={row.critical} onChange={(event) => void patchScenario(row.id, { critical: event.target.checked })} />
                  Critical
                </label>
                <Button size="icon" variant="ghost" aria-label={`Delete ${row.name}`} onClick={() => void patchScenario(row.id, { delete: true })}>
                  <Trash2 size={14} />
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <details data-cy="scenario-export" className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">Run from the command line</summary>
        <p className="text-muted-foreground mt-2 text-xs">
          Download the scenarios for LiveKit&apos;s simulator. It needs a LiveKit Cloud project.
        </p>
        <code className="bg-muted mt-2 block rounded px-2 py-1 text-xs">lk agent simulate text --scenarios scenarios.yaml --agent-name kora-voice-agent</code>
        <Button className="mt-2" size="sm" variant="outline" onClick={() => void exportYaml()}>
          Export scenarios.yaml
        </Button>
      </details>
    </section>
  );
}

function ResultRow({ row, open, onToggle }: { row: ScenarioResultRow; open: boolean; onToggle: () => void }) {
  const failed = row.assertions.filter((item) => !item.passed);
  const pending = row.status === "pending" || row.status === "running";
  const regression = row.live_passed === true && row.passed === false;
  return (
    <li data-cy="suite-result" data-status={row.status} className="rounded-lg border">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm">
        {pending ? (
          <span className="bg-muted mt-1 size-3 shrink-0 animate-pulse rounded-full" aria-hidden />
        ) : row.passed ? (
          <CheckCircle2 size={16} className="text-verified mt-0.5 shrink-0" aria-hidden />
        ) : (
          <XCircle size={16} className="text-critical mt-0.5 shrink-0" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1">
            <span className="font-medium">{row.name}</span>
            {row.critical ? <Badge variant="outline">Critical</Badge> : null}
            <span className="sr-only">{pending ? "Running" : row.passed ? "Passed" : "Failed"}</span>
          </span>
          {failed.map((item) => (
            <span key={item.key} data-cy="suite-failure" className="text-critical block text-xs">
              {item.label}: {item.detail}
            </span>
          ))}
          {row.error ? <span className="text-critical block text-xs">{row.error}</span> : null}
          {regression ? <span className="text-degraded block text-xs">Passed on live, fails on draft</span> : null}
          {row.live_passed === false && row.passed ? <span className="text-verified block text-xs">Failed on live, passes on draft</span> : null}
        </span>
        <span className="text-muted-foreground shrink-0 text-xs">{row.cost_credits ? `${row.cost_credits} credits` : "Included"}</span>
        <ChevronDown size={14} className={cn("text-muted-foreground mt-0.5 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open ? (
        <div className="space-y-2 border-t px-3 py-2 text-xs">
          <ul className="space-y-0.5">
            {row.assertions.map((item) => (
              <li key={item.key} className={item.passed ? "text-verified" : "text-critical"}>
                {item.passed ? "✓" : "✗"} {item.label}
              </li>
            ))}
          </ul>
          {row.judge ? (
            <p className="text-ai flex items-start gap-1">
              <Bot size={13} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                AI judge: {row.judge.passed === null ? "no verdict" : row.judge.passed ? "goal achieved" : "goal not achieved"}
                {row.judge.reason ? ` — ${row.judge.reason}` : ""}
              </span>
            </p>
          ) : null}
          <ol data-cy="suite-transcript" className="space-y-1">
            {row.transcript.map((line, index) => (
              <li key={index}>
                <span className="font-medium">{line.role === "user" ? "Caller" : line.role === "assistant" ? "Agent" : `Tool ${line.name}`}: </span>
                {line.role === "tool" ? JSON.stringify(line.output) : line.content}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </li>
  );
}
