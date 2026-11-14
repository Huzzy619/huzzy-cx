"use client";

import { useCallback, useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Centre = { id: string; name: string };
type Queue = {
  id: string;
  name: string;
  routing_strategy: string;
  is_active: boolean;
  centre: string;
};

export default function QueuesPage() {
  const [rows, setRows] = useState<Queue[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [centreId, setCentreId] = useState("");
  const [name, setName] = useState("");
  const [strategy, setStrategy] = useState("round_robin");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const centreRows = await tenantPage<Centre>("/contact-centres");
    setCentres(centreRows);
    if (!centreId && centreRows[0]) setCentreId(centreRows[0].id);
    const nested = await Promise.all(
      centreRows.map(async (centre) => {
        const queues = await tenantPage<Omit<Queue, "centre">>(`/contact-centres/${centre.id}/queues`);
        return queues.map((queue) => ({ ...queue, centre: centre.name }));
      }),
    );
    setRows(nested.flat());
  }, [centreId]);

  useEffect(() => {
    load().catch(() => setError("Could not load queues."));
  }, [load]);

  async function createQueue() {
    setError("");
    try {
      await tenantApi(`/contact-centres/${centreId}/queues`, {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          routing_strategy: strategy,
          max_wait_seconds: 60,
        }),
      });
      setName("");
      setToast("Queue created.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the queue.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Queues" description="Routing queues for each contact centre." />
      <Card>
        <CardHeader>
          <CardTitle>New queue</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="queue-name">Name</Label>
            <Input
              id="queue-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Payments"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="queue-centre">Contact centre</Label>
            <select
              id="queue-centre"
              className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              value={centreId}
              onChange={(event) => setCentreId(event.target.value)}
            >
              {centres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="queue-strategy">Strategy</Label>
            <select
              id="queue-strategy"
              className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              value={strategy}
              onChange={(event) => setStrategy(event.target.value)}
            >
              <option value="round_robin">Round robin</option>
              <option value="longest_idle">Longest idle</option>
            </select>
          </div>
          <Button disabled={!name.trim() || !centreId} onClick={() => void createQueue()}>
            Create queue
          </Button>
        </CardContent>
      </Card>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Queue</TableHead>
            <TableHead>Centre</TableHead>
            <TableHead>Strategy</TableHead>
            <TableHead>Active</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                No queues yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.centre}</TableCell>
                <TableCell>{row.routing_strategy}</TableCell>
                <TableCell>{row.is_active ? "Yes" : "No"}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
