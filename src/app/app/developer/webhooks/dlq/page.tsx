"use client";

import { ArrowLeft, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dlqDeliveries as seed, type DlqDelivery } from "@/lib/developer-data";

export default function DlqPage() {
  const [items, setItems] = useState<DlqDelivery[]>(seed);
  const [toast, setToast] = useState("");

  function replay(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    setToast("Replay queued in this preview — the delivery was removed from the list.");
  }

  function abandon(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    setToast("Delivery abandoned in this preview.");
  }

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/developer/webhooks">
            <ArrowLeft size={14} /> Webhooks
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title="Failed deliveries"
          description="Deliveries that exhausted retries and need attention."
          actions={
            <Button
              variant="outline"
              onClick={() => {
                setItems(seed);
                setToast("Queue refreshed in this preview.");
              }}
            >
              <RefreshCw size={13} /> Refresh
            </Button>
          }
        />
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Failed</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <span className="font-medium">{item.event}</span>
                    <span className="text-muted-foreground mt-0.5 block font-mono text-xs">
                      {item.id}
                    </span>
                  </TableCell>
                  <TableCell>
                    <code className="text-xs">{item.endpoint}</code>
                  </TableCell>
                  <TableCell className="tabular-nums">{item.attempts}×</TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.statusCode} · {item.reason}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{item.failedAt}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/app/developer/webhooks/dlq/${item.id}`}>Inspect</Link>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => replay(item.id)}>
                        <RotateCcw size={12} /> Replay
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Abandon delivery"
                        onClick={() => abandon(item.id)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center">
                    No failed deliveries. Everything is caught up.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
