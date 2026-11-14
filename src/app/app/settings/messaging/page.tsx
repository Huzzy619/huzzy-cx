"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Badge } from "@/components/ui/badge";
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
};

export default function MessagingSettingsPage() {
  const [channels, setChannels] = useState<MessagingChannel[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [centreId, setCentreId] = useState("");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [lastVerify, setLastVerify] = useState("");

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
    if (!centreId && centreRows[0]) setCentreId(centreRows[0].id);
  }

  useEffect(() => {
    void load().catch((caught) => {
      setError(caught instanceof ApiError ? caught.message : "Could not load messaging.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  return (
    <main className="space-y-6">
      <PageHeader
        title="Messaging"
        description="Connect WhatsApp messaging or a custom chat webhook. Voice WhatsApp stays under Telephony."
      />
      <SettingsNav />

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {lastVerify ? (
        <Card>
          <CardHeader>
            <CardTitle>Webhook verify token</CardTitle>
          </CardHeader>
          <CardContent>
            <code className="bg-muted block break-all rounded-md px-3 py-2 text-sm">
              {lastVerify}
            </code>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Connect WhatsApp (messaging)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="msg-centre">Contact centre</Label>
            <select
              id="msg-centre"
              className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
              value={centreId}
              onChange={(e) => setCentreId(e.target.value)}
            >
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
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
            <Button type="button" onClick={() => void connectWhatsApp()} disabled={!centreId || !waPhoneId || !waToken}>
              Connect WhatsApp messaging
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connect custom chat</CardTitle>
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
            <Button type="button" onClick={() => void connectGeneric()} disabled={!centreId || !gwUrl}>
              Connect custom chat
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Channels</CardTitle>
        </CardHeader>
        <CardContent>
          {channels.length === 0 ? (
            <p className="text-muted-foreground text-sm">No messaging channels yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Webhook</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {channels.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.channel_type}</Badge>
                    </TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell className="max-w-[240px]">
                      <code className="block truncate text-xs">{row.webhook_url}</code>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button type="button" variant="outline" size="sm" onClick={() => void disable(row.id)}>
                        Disable
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Toast message={toast} onDismiss={() => setToast("")} />
    </main>
  );
}
