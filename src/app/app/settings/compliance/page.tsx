"use client";

import { getWorkspaceTimeZone } from "@/lib/format";
import { Download, ScrollText, Shield } from "lucide-react";
import { useEffect, useState } from "react";

import { ListShell } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type SecurityAuditEvent = {
  id: string;
  action: string;
  action_label: string;
  actor_id: string;
  actor_label: string;
  resource_type: string;
  resource_id: string;
  ip_address: string | null;
  created_at: string;
};

type OperationalAuditEvent = {
  id: string;
  action: string;
  actor_type: string;
  actor_id: string;
  actor_label: string;
  resource_type: string;
  resource_id: string;
  occurred_at: string;
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    timeZone: getWorkspaceTimeZone(),
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CompliancePage() {
  const [security, setSecurity] = useState<SecurityAuditEvent[]>([]);
  const [operations, setOperations] = useState<OperationalAuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportBusy, setExportBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [securityRows, operationRows] = await Promise.all([
        tenantPage<SecurityAuditEvent>("/audit/security"),
        tenantPage<OperationalAuditEvent>("/audit/events"),
      ]);
      setSecurity(securityRows);
      setOperations(operationRows);
      setError("");
    } catch (caught: unknown) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not load the audit trail.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function exportSecurityLog() {
    setExportBusy(true);
    setError("");
    try {
      const rows = await tenantApi<SecurityAuditEvent[]>("/audit/security/export");
      const header = [
        "created_at",
        "action",
        "action_label",
        "actor",
        "resource_type",
        "resource_id",
        "ip_address",
      ];
      const lines = [
        header.join(","),
        ...rows.map((row) =>
          [
            row.created_at,
            row.action,
            row.action_label,
            row.actor_label,
            row.resource_type,
            row.resource_id,
            row.ip_address ?? "",
          ]
            .map((value) => JSON.stringify(value ?? ""))
            .join(","),
        ),
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "security-audit.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (caught: unknown) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not export the security audit log.",
      );
    } finally {
      setExportBusy(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Compliance & data"
        eyebrow="Settings"
        description="Security audit history and the controls that are available for this workspace."
        actions={
          <Button
            variant="outline"
            disabled={exportBusy || loading}
            onClick={() => void exportSecurityLog()}
          >
            <Download size={16} />
            {exportBusy ? "Exporting…" : "Export security audit"}
          </Button>
        }
      />

      {error ? <p role="alert" className="text-sm text-critical">{error}</p> : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <PolicyCard
          title="Recording retention"
          status="Not available yet"
          detail="Retention windows will be configurable here once NDPA retention policies ship."
        />
        <PolicyCard
          title="PII scrubbing"
          status="Not available yet"
          detail="Transcript redaction controls are not exposed in the console yet."
        />
        <PolicyCard
          title="National DND filtering"
          status="Enforced in campaigns"
          detail="Outbound dialling already blocks suppressed and DND contacts before each attempt."
          tone="live"
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Security audit log</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Sign-ins, invites, MFA changes, API key actions, and other IAM events for this workspace.
          </p>
        </div>
        <ListShell
          rows={security}
          loading={loading}
          searchPlaceholder="Search security events…"
          emptyTitle="No security events yet"
          emptyDescription="Authentication and team changes will appear here as they happen."
          columns={[
            {
              key: "when",
              header: "When",
              sticky: true,
              searchValue: (row) => formatWhen(row.created_at),
              cell: (row) => (
                <span className="text-muted-foreground whitespace-nowrap text-sm">
                  {formatWhen(row.created_at)}
                </span>
              ),
            },
            {
              key: "action",
              header: "Action",
              searchValue: (row) => `${row.action_label} ${row.action}`,
              cell: (row) => (
                <span className="inline-flex items-center gap-2">
                  <Shield size={14} className="text-muted-foreground" />
                  {row.action_label}
                </span>
              ),
            },
            {
              key: "actor",
              header: "Actor",
              searchValue: (row) => row.actor_label,
              cell: (row) => row.actor_label,
            },
            {
              key: "resource",
              header: "Resource",
              searchValue: (row) => `${row.resource_type} ${row.resource_id}`,
              cell: (row) =>
                row.resource_type || row.resource_id ? (
                  <span className="text-sm">
                    {[row.resource_type, row.resource_id].filter(Boolean).join(" · ")}
                  </span>
                ) : (
                  "—"
                ),
            },
            {
              key: "ip",
              header: "IP",
              searchValue: (row) => row.ip_address ?? "",
              cell: (row) => (
                <span className="text-muted-foreground text-sm">{row.ip_address || "—"}</span>
              ),
            },
          ]}
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Operational audit log</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Campaign lifecycle and other workspace actions recorded for accountability.
          </p>
        </div>
        <ListShell
          rows={operations}
          loading={loading}
          searchPlaceholder="Search operational events…"
          emptyTitle="No operational events yet"
          emptyDescription="Campaign approvals, starts, and similar actions will show here."
          columns={[
            {
              key: "when",
              header: "When",
              sticky: true,
              searchValue: (row) => formatWhen(row.occurred_at),
              cell: (row) => (
                <span className="text-muted-foreground whitespace-nowrap text-sm">
                  {formatWhen(row.occurred_at)}
                </span>
              ),
            },
            {
              key: "action",
              header: "Action",
              searchValue: (row) => row.action,
              cell: (row) => (
                <span className="inline-flex items-center gap-2">
                  <ScrollText size={14} className="text-muted-foreground" />
                  <code className="text-sm">{row.action}</code>
                </span>
              ),
            },
            {
              key: "actor",
              header: "Actor",
              searchValue: (row) => `${row.actor_label} ${row.actor_type}`,
              cell: (row) => row.actor_label,
            },
            {
              key: "resource",
              header: "Resource",
              searchValue: (row) => `${row.resource_type} ${row.resource_id}`,
              cell: (row) =>
                row.resource_type || row.resource_id ? (
                  <span className="text-sm">
                    {[row.resource_type, row.resource_id].filter(Boolean).join(" · ")}
                  </span>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </section>
    </main>
  );
}

function PolicyCard({
  title,
  status,
  detail,
  tone = "pending",
}: {
  title: string;
  status: string;
  detail: string;
  tone?: "pending" | "live";
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold">{title}</p>
        <Badge variant={tone === "live" ? "secondary" : "outline"}>{status}</Badge>
      </div>
      <p className="text-muted-foreground mt-2 text-sm">{detail}</p>
    </div>
  );
}
