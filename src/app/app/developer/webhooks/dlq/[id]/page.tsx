"use client";

import { ArrowLeft, Check, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dlqDeliveries, dlqPayload } from "@/lib/developer-data";

const headers = [
  ["content-type", "application/json"],
  ["kora-signature", "t=173... ,v1=8f3a…c2"],
  ["kora-event-id", "evt_9f31a2c4"],
  ["kora-delivery", "attempt 6 of 6"],
];

export default function DlqInspectionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const delivery = dlqDeliveries.find((item) => item.id === params.id) ?? dlqDeliveries[0];
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [toast, setToast] = useState("");

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/developer/webhooks/dlq">
            <ArrowLeft size={14} /> Dead-letter queue
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title={delivery.event}
          description={`${delivery.endpoint} · ${delivery.attempts} attempts · ${delivery.reason}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setAbandonOpen(true)}>
                <Trash2 size={13} /> Abandon
              </Button>
              <Button
                onClick={() => {
                  setToast("Replay queued in this preview.");
                  router.push("/app/developer/webhooks/dlq");
                }}
              >
                <RotateCcw size={13} /> Replay delivery
              </Button>
            </div>
          }
        />
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          Delivery · {delivery.id.toUpperCase()}
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-emerald-300/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
        Payload is redacted (customer name masked). No request was dispatched and replay is not
        connected.
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>Outbound payload</CardTitle>
            <CardDescription>JSON body sent to the receiver</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted overflow-x-auto rounded-lg border p-4 font-mono text-xs leading-relaxed">
              {JSON.stringify(dlqPayload, null, 2)}
            </pre>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Headers</CardTitle>
              <CardDescription>Signed request metadata</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {headers.map(([key, value]) => (
                <div
                  key={key}
                  className="flex flex-col gap-0.5 rounded-lg border px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <code className="text-muted-foreground font-mono">{key}</code>
                  <span className="font-medium break-all">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Receiver response</CardTitle>
              <CardDescription>Last attempt</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-red-300/50 bg-red-500/10 px-3 py-2.5">
                <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                  {delivery.statusCode} {delivery.reason}
                </p>
                <code className="mt-1 block font-mono text-[11px] text-red-900/80 dark:text-red-200/80">
                  {`{ "error": "upstream_unavailable", "retry_after": 60 }`}
                </code>
              </div>
              <div className="text-muted-foreground flex items-start gap-2 text-xs">
                <Check size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                A successful response returns <code className="mx-1 font-mono">200 OK</code> with an
                empty body.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ActionDialog
        open={abandonOpen}
        destructive
        title="Abandon this delivery?"
        description={delivery.id}
        consequence="The event will be deleted from the dead-letter queue and will not be retried."
        confirmLabel="Abandon delivery"
        onConfirm={() => {
          setToast("Delivery abandoned in this preview.");
          router.push("/app/developer/webhooks/dlq");
        }}
        onClose={() => setAbandonOpen(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
