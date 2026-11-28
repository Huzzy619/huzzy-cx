"use client";

import { FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TOOL_LABEL, type TemplateBinding } from "@/lib/activation";
import { ApiError, tenantApi } from "@/lib/api";

/**
 * ACT-12: a template's mock-data tools are labelled in studio and simulation, and block
 * publishing (and so any live channel) until an owner replaces or confirms them.
 */
export function MockToolsNotice({ agentId, onChange }: { agentId: string; onChange?: () => void }) {
  const [binding, setBinding] = useState<TemplateBinding | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    tenantApi<TemplateBinding>(`/voice-agents/${agentId}/template`)
      .then((value) => !cancelled && setBinding(value))
      // 404: not made from a template, nothing to label.
      .catch(() => !cancelled && setBinding(null));
    return () => {
      cancelled = true;
    };
  }, [agentId]);

  if (!binding || binding.mock_tools.length === 0) return null;
  const names = binding.mock_tools.map((tool) => TOOL_LABEL[tool] ?? tool).join(", ");

  async function confirm() {
    setBusy(true);
    try {
      setBinding(await tenantApi<TemplateBinding>(`/voice-agents/${agentId}/mock-tools/confirm`, { method: "POST" }));
      toast.success("Mock-data tools confirmed. You can publish this agent.");
      onChange?.();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Could not confirm the mock tools.");
    } finally {
      setBusy(false);
    }
  }

  if (binding.mock_confirmed) {
    return (
      <p data-cy="mock-tools-confirmed" className="text-muted-foreground flex items-center gap-2 text-xs">
        <FlaskConical size={14} aria-hidden /> Mock data confirmed for live use: {names}.
      </p>
    );
  }
  return (
    <div
      role="note"
      data-cy="mock-tools-notice"
      className="border-degraded/40 bg-degraded-bg text-degraded flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3 text-sm">
        <FlaskConical size={16} className="mt-0.5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">Mock data: {names}</p>
          <p className="opacity-90">
            This tool answers from the demo mock bank, not your systems. Tests use it freely. Publishing to a live channel is
            blocked until you replace it with your own integration (remove it under Tools) or confirm it may go live as it is.
          </p>
        </div>
      </div>
      <Button size="sm" variant="outline" className="bg-background shrink-0" data-cy="mock-tools-confirm" disabled={busy} onClick={() => void confirm()}>
        {busy ? "Confirming…" : "Confirm mock tools"}
      </Button>
    </div>
  );
}
