"use client";

import { ArrowRight, CircleCheck, Phone, Plus, RadioTower, Zap } from "lucide-react";
import Link from "next/link";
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
import { phoneNumbers as seed, telephonyProviders, type PhoneNumber } from "@/lib/settings-data";
import { cn } from "@/lib/utils";

export default function TelephonyPage() {
  const [numbers, setNumbers] = useState<PhoneNumber[]>(seed);
  const [toast, setToast] = useState("");

  function provision() {
    setNumbers((current) => [
      ...current,
      {
        id: `n-${Date.now()}`,
        number: "Being assigned…",
        label: "New line",
        queue: "Unassigned",
        provider: "Twilio",
        status: "Provisioning",
      },
    ]);
    setToast("Number provisioning simulated — it will show as Active shortly.");
    setTimeout(
      () =>
        setNumbers((current) =>
          current.map((item) =>
            item.status === "Provisioning"
              ? { ...item, number: "+44 20 7946 0210", status: "Active" }
              : item,
          ),
        ),
      2500,
    );
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Telephony"
        description="Voice providers, phone numbers and routing."
        actions={
          <Button onClick={provision}>
            <Plus size={14} /> Provision number
          </Button>
        }
      />
      <SettingsNav />

      <Card>
        <CardHeader>
          <CardTitle>Providers</CardTitle>
          <CardDescription>Connect numbers and media for voice calls</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {telephonyProviders.map((provider) => (
            <div
              key={provider.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border px-3 py-3"
            >
              <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg">
                <RadioTower size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{provider.name}</p>
                <p className="text-muted-foreground text-xs">{provider.detail}</p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "gap-1",
                  provider.status === "Connected" &&
                    "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
                )}
              >
                <CircleCheck size={12} /> {provider.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b">
          <CardTitle>Phone numbers</CardTitle>
          <CardDescription>Assign numbers to specialized AI agents for inbound dispatch</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Label</TableHead>
                <TableHead>AI agent</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {numbers.map((number) => (
                <TableRow key={number.id}>
                  <TableCell>
                    <code className="font-mono text-xs">{number.number}</code>
                  </TableCell>
                  <TableCell>{number.label}</TableCell>
                  <TableCell className="text-muted-foreground">{number.queue}</TableCell>
                  <TableCell>{number.provider}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "gap-1",
                        number.status === "Active" &&
                          "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
                        number.status === "Provisioning" &&
                          "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                      )}
                    >
                      {number.status === "Provisioning" ? (
                        <>
                          <Zap size={11} /> Provisioning
                        </>
                      ) : (
                        number.status
                      )}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 py-0">
          <span className="bg-brand/10 text-brand grid size-10 place-items-center rounded-xl">
            <Phone size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">Inbound routing</h3>
            <p className="text-muted-foreground text-sm">
              Numbers dispatch to specialized AI agents by default. Human queues are escalation
              destinations when an agent hands off.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/app/designer/voice-agents">
              Manage agents <ArrowRight size={13} />
            </Link>
          </Button>
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
