"use client";

import { AlertTriangle, ArrowUpRight, Pause, Play, Plus, Send, Webhook } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  dlqDeliveries,
  webhookEndpoints as seedEndpoints,
  webhookEvents,
  type WebhookEndpoint,
} from "@/lib/developer-data";
import { cn } from "@/lib/utils";

export default function WebhooksPage() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>(seedEndpoints);
  const [addOpen, setAddOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>([]);
  const [toast, setToast] = useState("");

  function toggleStatus(id: string) {
    setEndpoints((current) =>
      current.map((endpoint) =>
        endpoint.id === id
          ? { ...endpoint, status: endpoint.status === "Active" ? "Paused" : "Active" }
          : endpoint,
      ),
    );
  }

  function toggleEvent(event: string) {
    setEvents((current) =>
      current.includes(event) ? current.filter((item) => item !== event) : [...current, event],
    );
  }

  function addEndpoint() {
    setEndpoints((current) => [
      ...current,
      {
        id: `wh-${Date.now()}`,
        url,
        events: [...events],
        environment: "Live",
        status: "Active",
        successRate: 100,
        lastDelivery: "Never",
      },
    ]);
    setAddOpen(false);
    setUrl("");
    setEvents([]);
    setToast("Endpoint added to this preview.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Webhook endpoints"
        description="Receive signed events for interactions, campaigns and payments."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/app/developer/webhooks/dlq">
                <AlertTriangle size={13} /> Dead-letter queue ({dlqDeliveries.length})
              </Link>
            </Button>
            <Button onClick={() => setAddOpen(!addOpen)}>
              <Plus size={14} /> Add endpoint
            </Button>
          </div>
        }
      />

      {addOpen ? (
        <Card>
          <CardHeader>
            <CardTitle>New endpoint</CardTitle>
            <CardDescription>Choose the events to subscribe to</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="webhook-url">Endpoint URL</Label>
              <Input
                id="webhook-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com/hooks/kora"
              />
            </div>
            <div className="space-y-2">
              <Label>Events</Label>
              <div className="flex flex-wrap gap-1.5">
                {webhookEvents.map((event) => {
                  const active = events.includes(event);
                  return (
                    <button
                      key={event}
                      type="button"
                      onClick={() => toggleEvent(event)}
                      className={cn(
                        "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                        active
                          ? "border-brand/40 bg-brand/10 text-brand"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {event}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs">
                A signing secret is generated on save and shown once.
              </span>
              <Button disabled={!url || events.length === 0} onClick={addEndpoint}>
                Save endpoint
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="divide-y p-0">
          {endpoints.map((endpoint) => (
            <div
              key={endpoint.id}
              className="flex flex-wrap items-start gap-3 px-4 py-4 lg:flex-nowrap"
            >
              <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
                <Webhook size={15} />
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="truncate font-mono text-xs sm:text-sm">{endpoint.url}</code>
                  <Badge
                    variant="outline"
                    className={
                      endpoint.environment === "Live"
                        ? "border-brand/40 bg-brand/10 text-brand"
                        : "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300"
                    }
                  >
                    {endpoint.environment}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={
                      endpoint.status === "Active"
                        ? "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                        : "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                    }
                  >
                    {endpoint.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {endpoint.events.map((event) => (
                    <Badge
                      key={event}
                      variant="secondary"
                      className="rounded-md font-mono text-[10px]"
                    >
                      {event}
                    </Badge>
                  ))}
                </div>
                <p className="text-muted-foreground text-xs">
                  Success {endpoint.successRate}% · Last delivery {endpoint.lastDelivery}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setToast("Test event queued in this preview — no request dispatched.")
                  }
                >
                  <Send size={12} /> Test
                </Button>
                <Button variant="outline" size="sm" onClick={() => toggleStatus(endpoint.id)}>
                  {endpoint.status === "Active" ? (
                    <>
                      <Pause size={12} /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={12} /> Resume
                    </>
                  )}
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/app/developer/webhooks/dlq">
                    Deliveries <ArrowUpRight size={12} />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
