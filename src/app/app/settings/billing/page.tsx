"use client";

import { CreditCard, Download, MessageSquare, PhoneCall, Sparkles } from "lucide-react";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { invoices } from "@/lib/settings-data";
import { cn } from "@/lib/utils";

const usage = [
  {
    label: "Voice minutes",
    used: 18240,
    total: 25000,
    unit: "min",
    icon: PhoneCall,
    bar: "bg-sky-500",
    iconClass: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  },
  {
    label: "Messaging",
    used: 42600,
    total: 60000,
    unit: "msgs",
    icon: MessageSquare,
    bar: "bg-violet-500",
    iconClass: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
  },
  {
    label: "AI resolutions",
    used: 3105,
    total: 5000,
    unit: "convos",
    icon: Sparkles,
    bar: "bg-brand",
    iconClass: "bg-brand/10 text-brand",
  },
];

export default function BillingPage() {
  const [toast, setToast] = useState("");
  return (
    <main className="space-y-6">
      <PageHeader
        title="Billing & usage"
        description="Plan, consumption and invoices."
        actions={
          <Button onClick={() => setToast("Plan change is disabled in this preview.")}>
            Change plan
          </Button>
        }
      />
      <SettingsNav />

      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4 py-0">
          <div>
            <Badge variant="secondary" className="mb-2 rounded-md text-[10px] tracking-wide">
              ENTERPRISE
            </Badge>
            <h2 className="text-lg font-semibold">Northstar Enterprise</h2>
            <p className="text-muted-foreground text-sm">
              40 seats · unlimited workflows · 99.95% uptime SLA
            </p>
            <p className="text-muted-foreground mt-2 text-xs">
              Renews on 01 Nov 2026 · Payment method <b className="text-foreground">Visa •••• 4812</b>
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tracking-tight">₦1,850,000</p>
            <p className="text-muted-foreground text-xs">per month + usage</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {usage.map(({ label, used, total, unit, icon: Icon, bar, iconClass }) => {
          const pct = Math.round((used / total) * 100);
          return (
            <Card key={label} className="gap-0 py-4">
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className={cn("grid size-8 place-items-center rounded-lg", iconClass)}>
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{label}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">{pct}%</span>
                    </div>
                  </div>
                </div>
                <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                  <div className={cn("h-full rounded-full", bar)} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-muted-foreground text-xs">
                  {used.toLocaleString()} / {total.toLocaleString()} {unit}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b">
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Downloadable statements</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>
                    <code className="font-mono text-xs">{invoice.id}</code>
                  </TableCell>
                  <TableCell>{invoice.period}</TableCell>
                  <TableCell className="font-medium">{invoice.amount}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    >
                      {invoice.status}
                    </Badge>
                    <span className="text-muted-foreground mt-0.5 block text-xs">{invoice.date}</span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setToast(`${invoice.id} download simulated in this preview.`)
                      }
                    >
                      <Download size={13} /> PDF
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment method</CardTitle>
          <CardDescription>Card used for recurring charges</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <span className="bg-muted text-muted-foreground grid size-10 place-items-center rounded-xl">
            <CreditCard size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Visa ending 4812</p>
            <p className="text-muted-foreground text-xs">Expires 08 / 2028 · Northstar Financial</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setToast("Card update is disabled in this preview.")}
          >
            Update card
          </Button>
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
