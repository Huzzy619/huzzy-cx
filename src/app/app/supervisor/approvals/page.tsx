"use client";

import { ArrowUpRight, Clock3, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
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
import { approvalRows } from "@/lib/supervisor-data";
import { cn } from "@/lib/utils";

const riskTone: Record<string, string> = {
  High: "border-red-300 bg-red-500/10 text-red-800 dark:text-red-300",
  Medium: "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Low: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

export default function ApprovalsPage() {
  const [dialog, setDialog] = useState<{
    open: boolean;
    id?: string;
    action?: "approve" | "reject";
    label?: string;
  }>({ open: false });
  const [toast, setToast] = useState("");

  return (
    <main className="space-y-6">
      <PageHeader
        title="Approval queue"
        description="High-risk financial actions awaiting your decision."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="gap-0 py-4">
          <CardContent className="flex items-center gap-3">
            <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
              <ShieldAlert size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium">Pending</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums">
                {String(approvalRows.length).padStart(2, "0")}
              </p>
            </div>
            <p className="text-muted-foreground text-right text-[11px]">Requires a supervisor</p>
          </CardContent>
        </Card>
        <Card className="gap-0 py-4">
          <CardContent className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-400">
              <Clock3 size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium">Oldest request</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums">1 hr</p>
            </div>
            <p className="text-muted-foreground text-right text-[11px]">Within SLA</p>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Requested by</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvalRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="font-medium">
                      {row.type} · {row.amount}
                    </span>
                    <span className="text-muted-foreground mt-0.5 block text-xs">
                      {row.reference}
                    </span>
                  </TableCell>
                  <TableCell>{row.customer}</TableCell>
                  <TableCell className="text-muted-foreground">{row.requestedBy}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn(riskTone[row.risk])}>
                      {row.risk}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.age}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/app/supervisor/approvals/${row.id}`}>
                          Review <ArrowUpRight size={12} />
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-emerald-300 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                        onClick={() =>
                          setDialog({
                            open: true,
                            id: row.id,
                            action: "approve",
                            label: `${row.type} ${row.amount}`,
                          })
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-300 text-red-700 hover:bg-red-500/10 dark:text-red-300"
                        onClick={() =>
                          setDialog({
                            open: true,
                            id: row.id,
                            action: "reject",
                            label: `${row.type} ${row.amount}`,
                          })
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-xs">
          Decisions here are illustrative and do not move any money.
        </CardFooter>
      </Card>

      <ActionDialog
        open={dialog.open}
        destructive={dialog.action === "reject"}
        title={dialog.action === "approve" ? "Approve this request?" : "Reject this request?"}
        description={dialog.label ?? ""}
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
