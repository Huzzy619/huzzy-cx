"use client";

import { ArrowLeft, Check, History, ShieldAlert, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { approvalRows } from "@/lib/supervisor-data";
import { personaLanding } from "@/lib/persona";
import { cn } from "@/lib/utils";
import { usePersonaStore } from "@/stores/persona";

const CURRENT_USER = "Amaka Nwosu";

const riskTone: Record<string, string> = {
  High: "border-red-300 bg-red-500/10 text-red-800 dark:text-red-300",
  Medium: "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Low: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

export default function ApprovalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const request = approvalRows.find((item) => item.id === params.id) ?? approvalRows[0];
  const setPersona = usePersonaStore((s) => s.setPersona);
  const [dialog, setDialog] = useState<{ open: boolean; action?: "approve" | "reject" }>({
    open: false,
  });
  const [toast, setToast] = useState("");
  const selfInitiated = request.requestedBy === CURRENT_USER;

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/supervisor/approvals">
            <ArrowLeft size={14} /> Approvals
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title={`${request.type} · ${request.amount}`}
          description={`Requested by ${request.requestedBy} · ${request.age}`}
          actions={
            <Badge variant="outline" className={cn("px-3 py-1 text-sm", riskTone[request.risk])}>
              {request.risk} risk
            </Badge>
          }
        />
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          Approval · {request.reference}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Request details</CardTitle>
            <CardDescription>Everything the agent submitted</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Type", request.type],
                  ["Amount", request.amount],
                  ["Customer", request.customer],
                  ["Requested by", request.requestedBy],
                  ["Risk rating", request.risk],
                  ["Submitted", request.age],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="rounded-lg border px-3 py-2.5">
                  <dt className="text-muted-foreground text-xs">{label}</dt>
                  <dd className="mt-0.5 text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="bg-muted/40 flex gap-2.5 rounded-lg border px-3 py-3 text-sm leading-relaxed">
              <ShieldAlert size={14} className="text-brand mt-0.5 shrink-0" />
              <p>
                {request.customer} contacted support about a duplicate charge. The agent has verified
                identity by last four card digits and recommends a goodwill{" "}
                {request.type.toLowerCase()} as the first this year.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setDialog({ open: true, action: "reject" })}>
                <X size={14} /> Reject
              </Button>
              <Button
                disabled={selfInitiated}
                title={
                  selfInitiated
                    ? `Four-eyes control: ${request.requestedBy} initiated this ${request.type.toLowerCase()} and cannot approve it. Ask another supervisor.`
                    : undefined
                }
                onClick={() => setDialog({ open: true, action: "approve" })}
              >
                <Check size={14} /> Approve request
              </Button>
            </div>

            {selfInitiated ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-900 dark:text-amber-200">
                <ShieldAlert size={14} className="mt-0.5 shrink-0" />
                <span>
                  Separation of duties: you initiated this request, so you cannot approve it. A
                  different supervisor must sign off.
                </span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle>Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  icon: UserRound,
                  title: "Customer since 2019",
                  detail: "Autopay active · 1 prior refund",
                },
                {
                  icon: History,
                  title: "Policy check passed",
                  detail: "Within first-time goodwill limit",
                },
                {
                  icon: ShieldAlert,
                  title: "High-risk flag",
                  detail: "Amount exceeds ₦40,000 threshold",
                },
              ].map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex gap-2.5 text-sm">
                  <Icon size={14} className="text-muted-foreground mt-0.5 shrink-0" />
                  <span>
                    <span className="block font-medium">{title}</span>
                    <span className="text-muted-foreground text-xs">{detail}</span>
                  </span>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full"
                onClick={() => {
                  setPersona("admin");
                  router.push(personaLanding.admin);
                }}
              >
                <UserRound size={13} /> Preview as the finance approver
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ActionDialog
        open={dialog.open}
        destructive={dialog.action === "reject"}
        title={dialog.action === "approve" ? "Approve this request?" : "Reject this request?"}
        description={`${request.type} · ${request.amount} · ${request.customer}`}
        consequence={
          dialog.action === "approve"
            ? "The action would be executed and the agent notified. No money moves in this preview."
            : "The agent will be told the request was declined and asked to re-check policy."
        }
        confirmLabel={dialog.action === "approve" ? "Approve" : "Reject"}
        onConfirm={() =>
          setToast(
            dialog.action === "approve"
              ? "Approved in preview — no action taken."
              : "Rejected in preview — no action taken.",
          )
        }
        onClose={() => setDialog({ open: false })}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
