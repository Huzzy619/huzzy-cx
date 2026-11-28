"use client";

import { MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoutingDialog, type RoutingChoice } from "@/components/routing-dialog";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Centre = { id: string; name: string };
type MessagingChannel = {
  id: string;
  name: string;
  channel_type: string;
  provider_type: string;
  status: string;
  phone_number_id: string;
  display_address: string;
  outbound_url: string;
  webhook_url: string;
  webhook_verify_token?: string | null;
  workflow_definition_id?: string | null;
};

export default function MessagingSettingsPage() {
  const [channels, setChannels] = useState<MessagingChannel[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [centreId, setCentreId] = useState("");
  const [toast, setToast] = useState("");
  const [routingChannel, setRoutingChannel] = useState<string | null>(null);
  const [routingBusy, setRoutingBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastVerify, setLastVerify] = useState("");
  const [loading, setLoading] = useState(true);

  const [waName, setWaName] = useState("WhatsApp messaging");
  const [waPhoneId, setWaPhoneId] = useState("");
  const [waToken, setWaToken] = useState("");
  const [waDisplay, setWaDisplay] = useState("");

  const [gwName, setGwName] = useState("Custom chat");
  const [gwUrl, setGwUrl] = useState("");
  const [gwToken, setGwToken] = useState("");
  const [gwSecret, setGwSecret] = useState("");
  const [gwVerify, setGwVerify] = useState("");

  async function load() {
    const [channelRows, centreRows] = await Promise.all([
      tenantPage<MessagingChannel>("/messaging/channels"),
      tenantPage<Centre>("/contact-centres"),
    ]);
    setChannels(channelRows);
    setCentres(centreRows);
    setCentreId((current) => current || centreRows[0]?.id || "");
    setError("");
  }

  useEffect(() => {
    void load()
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load messaging.");
      })
      .finally(() => setLoading(false));
  }, []);

  async function connectWhatsApp() {
    setError("");
    try {
      const row = await tenantApi<MessagingChannel>("/messaging/channels/connect/meta", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          phone_number_id: waPhoneId,
          access_token: waToken,
          name: waName,
          display_address: waDisplay,
        }),
      });
      setWaToken("");
      setLastVerify(row.webhook_verify_token || "");
      setToast("WhatsApp messaging connected. Copy the webhook URL into Meta.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not connect WhatsApp messaging.");
    }
  }

  async function connectGeneric() {
    setError("");
    try {
      const row = await tenantApi<MessagingChannel>("/messaging/channels/connect/generic", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          outbound_url: gwUrl,
          name: gwName,
          access_token: gwToken,
          signing_secret: gwSecret,
          verify_token: gwVerify,
        }),
      });
      setGwToken("");
      setGwSecret("");
      setLastVerify(row.webhook_verify_token || "");
      setToast("Custom chat connected. Point inbound webhooks at the URL below.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not connect custom chat.");
    }
  }

  async function disable(id: string) {
    await tenantApi(`/messaging/channels/${id}/disable`, { method: "POST" });
    setToast("Channel disabled.");
    await load();
  }

  async function routeChannel(choice: RoutingChoice) {
    if (!routingChannel || choice.kind === "agent") return;
    setRoutingBusy(true);
    try {
      await tenantApi(`/messaging/channels/${routingChannel}/orchestration`, {
        method: "PATCH",
        body: JSON.stringify(
          choice.kind === "workflow" ? { workflow_definition_id: choice.workflow_definition_id } : { clear_workflow: true },
        ),
      });
      setToast(choice.kind === "workflow" ? "This channel will now follow the workflow." : "Workflow removed. The channel uses its digital agent again.");
      setRoutingChannel(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update how this channel is answered.");
    } finally {
      setRoutingBusy(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Messaging"
        eyebrow="Settings"
        description="Connect WhatsApp messaging or a custom chat webhook. Simple path uses the digital agent; optional workflows can orchestrate the journey."
      />

      {error ? <p className="text-sm text-critical">{error}</p> : null}
      {lastVerify ? (
        <Card className="rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>Webhook verify token</CardTitle>
            <CardDescription>Copy this into your provider configuration once.</CardDescription>
          </CardHeader>
          <CardContent>
            <code className="bg-muted block break-all rounded-xl px-3 py-2 text-sm">
              {lastVerify}
            </code>
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Connect WhatsApp (messaging)</CardTitle>
          <CardDescription>Text messaging only — voice stays under Telephony.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="msg-centre">Contact centre</Label>
            <Select
              value={centreId || undefined}
              onValueChange={setCentreId}
              disabled={!centres.length}
            >
              <SelectTrigger id="msg-centre" className="w-full">
                <SelectValue placeholder="Select a centre" />
              </SelectTrigger>
              <SelectContent>
                {centres.map((centre) => (
                  <SelectItem key={centre.id} value={centre.id}>
                    {centre.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-name">Name</Label>
            <Input id="wa-name" value={waName} onChange={(e) => setWaName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-display">Display number</Label>
            <Input
              id="wa-display"
              value={waDisplay}
              onChange={(e) => setWaDisplay(e.target.value)}
              placeholder="+234…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-phone">Phone number ID</Label>
            <Input
              id="wa-phone"
              value={waPhoneId}
              onChange={(e) => setWaPhoneId(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-token">Access token</Label>
            <Input
              id="wa-token"
              type="password"
              value={waToken}
              onChange={(e) => setWaToken(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              variant="brand"
              type="button"
              onClick={() => void connectWhatsApp()}
              disabled={!centreId || !waPhoneId || !waToken}
            >
              Connect WhatsApp messaging
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Connect custom chat</CardTitle>
          <CardDescription>Bring a third-party chat webhook into the desk.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="gw-name">Name</Label>
            <Input id="gw-name" value={gwName} onChange={(e) => setGwName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-url">Outbound URL</Label>
            <Input
              id="gw-url"
              value={gwUrl}
              onChange={(e) => setGwUrl(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-token">Outbound auth token</Label>
            <Input
              id="gw-token"
              type="password"
              value={gwToken}
              onChange={(e) => setGwToken(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gw-secret">Inbound signing secret</Label>
            <Input
              id="gw-secret"
              type="password"
              value={gwSecret}
              onChange={(e) => setGwSecret(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="gw-verify">Verify token (optional)</Label>
            <Input
              id="gw-verify"
              value={gwVerify}
              onChange={(e) => setGwVerify(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              variant="brand"
              type="button"
              onClick={() => void connectGeneric()}
              disabled={!centreId || !gwUrl}
            >
              Connect custom chat
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Channels</h2>
        <ListShell
          rows={channels}
          loading={loading}
          searchPlaceholder="Search channels…"
          emptyTitle="No messaging channels yet"
          emptyDescription="Connect WhatsApp messaging or a custom chat webhook above."
          columns={[
            {
              key: "name",
              header: "Name",
              sticky: true,
              searchValue: (row) => row.name,
              cell: (row) => (
                <span className="inline-flex items-center gap-2">
                  <MessageSquare size={14} className="text-muted-foreground" />
                  {row.name}
                </span>
              ),
            },
            {
              key: "type",
              header: "Type",
              searchValue: (row) => row.channel_type,
              cell: (row) => <StatusBadge status={row.channel_type} />,
            },
            {
              key: "status",
              header: "Status",
              searchValue: (row) => row.status,
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: "webhook",
              header: "Webhook",
              searchValue: (row) => row.webhook_url,
              cell: (row) => (
                <code className="block max-w-[240px] truncate text-xs">{row.webhook_url}</code>
              ),
            },
            {
              key: "orchestration",
              header: "Answered by",
              searchValue: (row) =>
                row.workflow_definition_id ? "workflow" : "digital agent",
              cell: (row) =>
                row.workflow_definition_id ? "Workflow" : "Digital agent",
            },
            {
              key: "actions",
              header: "",
              cell: (row) => (
                <div className="flex justify-end gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRoutingChannel(row.id)}
                  >
                    Use a workflow
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void disable(row.id)}
                  >
                    Disable
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <RoutingDialog
        open={routingChannel !== null}
        onOpenChange={(open) => !open && setRoutingChannel(null)}
        title="Use a workflow for this channel"
        description="By default a digital agent answers messages. Pick a published workflow if you need steps like ID checks or approvals first."
        allowAgent={false}
        busy={routingBusy}
        onSave={routeChannel}
      />
      <Toast message={toast} onDismiss={() => setToast("")} />
    </main>
  );
}
