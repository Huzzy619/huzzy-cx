"use client";

import { Check, Circle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ActionDialog } from "@/components/action-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, tenantApi } from "@/lib/api";
import type { GateReason, PublishGate } from "@/lib/studio";

export type Checklist = {
  ready: boolean;
  required: { key: string; ok: boolean; label: string }[];
  warnings: { key: string; ok: boolean; label: string }[];
};

/**
 * STUDIO-33/43: the shipped consequence dialog plus the suite result, the diff summary, the numbers that
 * pick up the new version, this month's run usage, and typed acknowledgement for non-critical failures.
 * The server enforces the same gate; `serverReasons` shows a 409 from the publish call itself.
 */
export function PublishDialog({
  open,
  agentId,
  agentName,
  checklist,
  checklistLoading,
  busy,
  serverReasons,
  onConfirm,
  onClose,
}: {
  open: boolean;
  agentId: string;
  agentName: string;
  checklist: Checklist | null;
  checklistLoading: boolean;
  busy: boolean;
  serverReasons: GateReason[];
  onConfirm: (acknowledgement: string) => void;
  onClose: () => void;
}) {
  const [gate, setGate] = useState<(PublishGate & { numbers?: { e164: string; version: number }[] }) | null>(null);
  const [gateError, setGateError] = useState("");
  const [ack, setAck] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      tenantApi<PublishGate>(`/voice-agents/${agentId}/publish-gate?version=draft&acknowledgement=${encodeURIComponent(ack)}`)
        .then((body) => !cancelled && (setGate(body), setGateError("")))
        .catch((caught) => {
          if (cancelled) return;
          // No draft: nothing new to publish beyond live.
          setGate(null);
          setGateError(caught instanceof ApiError && caught.status === 404 ? "There are no unpublished changes." : "Couldn’t check the test suite.");
        });
    }, ack ? 250 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, agentId, ack]);

  const reasons = serverReasons.length ? serverReasons : (gate?.reasons ?? []);
  const blockingReasons = reasons.filter((reason) => reason.code !== "acknowledgement_required");
  const allowed = Boolean(gate?.allowed) && !serverReasons.some((reason) => reason.code !== "acknowledgement_required");
  const pendingRequired = checklist?.required.filter((item) => !item.ok) ?? [];

  return (
    <ActionDialog
      open={open}
      title={`Publish ${agentName}?`}
      description="This publishes the autosaved draft as the live version."
      consequence="New sessions will use this version. Sessions already in progress keep the version they started with."
      confirmLabel="Confirm publish"
      onConfirm={() => onConfirm(ack)}
      onClose={onClose}
      confirmDisabled={busy || checklistLoading || !checklist?.ready || !allowed}
    >
      <div data-cy="publish-modal" className="max-h-80 space-y-3 overflow-y-auto text-sm">
        {pendingRequired.length ? (
          <ul className="space-y-1">
            {checklist?.required.map((item) => (
              <li key={item.key} className="flex items-center gap-2">
                {item.ok ? <Check size={14} className="text-verified" /> : <Circle size={14} className="text-critical" />}
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}
        {gateError ? <p className="text-critical">{gateError}</p> : null}
        {gate ? (
          <>
            <div data-cy="publish-suite">
              <p className="font-medium">Test suite</p>
              {gate.scenarios === 0 ? (
                <p className="text-muted-foreground">No scenarios yet — add some in Try it › Suite.</p>
              ) : gate.run ? (
                <p className={gate.run.failed ? "text-critical" : "text-verified"}>
                  {gate.run.passed}/{gate.run.total} passing on v{gate.run.version}
                  {gate.accepted_via === "last_passing_run" ? " (last passing run on this draft, accepted because the workspace is out of runs and credits)" : ""}
                </p>
              ) : (
                <p className="text-muted-foreground">Not run on this draft.</p>
              )}
              {gate.usage ? (
                <p data-cy="publish-usage" className="text-muted-foreground text-xs">
                  {gate.usage.text_runs_used} of {gate.usage.text_allowance} included runs used this month · next run{" "}
                  {gate.usage.next_run.credits ? `costs ${gate.usage.next_run.credits} credits` : "is free"} · balance {gate.usage.balance} credits
                </p>
              ) : null}
            </div>
            {gate.diff ? (
              <div>
                <p className="font-medium">Changes from live</p>
                <p className="text-muted-foreground" data-cy="publish-diff">
                  {gate.diff.length ? `${gate.diff.length} field${gate.diff.length === 1 ? "" : "s"}: ${gate.diff.map((row) => row.label).join(", ")}` : "No changes."}
                </p>
              </div>
            ) : null}
            <div>
              <p className="font-medium">Numbers</p>
              <p className="text-muted-foreground">
                {gate.numbers?.length
                  ? gate.numbers.map((row) => `${row.e164} (bound to v${row.version})`).join(", ")
                  : "No numbers are bound to this agent; browser tests and workflows pick up the new version."}
              </p>
            </div>
          </>
        ) : null}
        {blockingReasons.length ? (
          <div data-cy="gate-reasons" role="alert" className="space-y-1">
            {blockingReasons.map((reason) => (
              <p key={reason.code} className="text-critical">
                {reason.message}
                {reason.code === "no_run" && reason.message.includes("top up") ? (
                  <>
                    {" "}
                    <Link className="underline" href="/app/settings/billing">
                      Top up
                    </Link>
                  </>
                ) : null}
              </p>
            ))}
          </div>
        ) : null}
        {gate?.needs_acknowledgement ? (
          <div className="space-y-1">
            <Label htmlFor="publish-ack" className="text-degraded">
              {gate.run?.failed} non-critical scenario{gate.run?.failed === 1 ? "" : "s"} failed. Type {gate.acknowledgement_word} to publish anyway.
            </Label>
            <Input id="publish-ack" data-cy="publish-ack" value={ack} onChange={(event) => setAck(event.target.value)} />
          </div>
        ) : null}
      </div>
    </ActionDialog>
  );
}
