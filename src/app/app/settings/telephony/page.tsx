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
type Trunk = {
  id: string;
  name: string;
  status: string;
  provider?: string;
  connection_status?: string;
  sip_uri?: string;
  dids: string[];
  twilio_trunk_sid?: string;
};
type WhatsAppConnection = {
  id: string;
  name: string;
  status: string;
  whatsapp_phone_number_id: string;
  display_e164: string;
  webhook_url: string;
  webhook_verify_token?: string | null;
  connector_available?: boolean;
};
type TwilioNumber = { sid: string; e164: string; friendly_name: string };

export default function TelephonyPage() {
  const [trunks, setTrunks] = useState<Trunk[]>([]);
  const [whatsapp, setWhatsapp] = useState<WhatsAppConnection[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [did, setDid] = useState("");
  const [twilioSid, setTwilioSid] = useState("");
  const [twilioToken, setTwilioToken] = useState("");
  const [twilioName, setTwilioName] = useState("");
  const [twilioNumbers, setTwilioNumbers] = useState<TwilioNumber[]>([]);
  const [selectedSids, setSelectedSids] = useState<string[]>([]);
  const [waPhoneId, setWaPhoneId] = useState("");
  const [waToken, setWaToken] = useState("");
  const [waName, setWaName] = useState("");
  const [waDisplay, setWaDisplay] = useState("");
  const [waAvailable, setWaAvailable] = useState(false);
  const [lastWaVerify, setLastWaVerify] = useState("");
  const [sipUriHint, setSipUriHint] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function load() {
    const [trunkRows, centreRows, waRows, config] = await Promise.all([
      tenantPage<Trunk>("/telephony/trunks"),
      tenantPage<Centre>("/contact-centres"),
      tenantPage<WhatsAppConnection>("/telephony/whatsapp/connections"),
      tenantApi<{
        sip_uri: string;
        whatsapp_voice?: boolean;
        whatsapp_connector_available?: boolean;
      }>("/telephony/config"),
    ]);
    setTrunks(trunkRows);
    setCentres(centreRows);
    setWhatsapp(waRows);
    setWaAvailable(
      Boolean(config.whatsapp_voice ?? config.whatsapp_connector_available),
    );
    if (!centreId && centreRows[0]) setCentreId(centreRows[0].id);
    setSipUriHint(config.sip_uri || trunkRows.find((row) => row.sip_uri)?.sip_uri || "");
  }

  useEffect(() => {
    load().catch((caught) => {
      setError(caught instanceof ApiError ? caught.message : "Could not load telephony.");
    });
  }, []);

  async function createTrunk() {
    setError("");
    try {
      await tenantApi("/telephony/trunks", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          name,
          numbers: did ? [did] : [],
        }),
      });
      setName("");
      setDid("");
      setToast("Trunk created.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the trunk.");
    }
  }

  async function loadTwilioNumbers() {
    setError("");
    try {
      const numbers = await tenantApi<TwilioNumber[]>("/telephony/twilio/numbers", {
        method: "POST",
        body: JSON.stringify({
          account_sid: twilioSid,
          auth_token: twilioToken,
        }),
      });
      setTwilioNumbers(numbers);
      setSelectedSids(numbers.length === 1 ? [numbers[0].sid] : []);
      setToast(`Loaded ${numbers.length} Twilio number(s).`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not list Twilio numbers.");
    }
  }

  async function connectTwilio() {
    setError("");
    try {
      const trunk = await tenantApi<Trunk>("/telephony/twilio/connect", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          account_sid: twilioSid,
          auth_token: twilioToken,
          name: twilioName,
          phone_number_sids: selectedSids,
        }),
      });
      setTwilioToken("");
      setToast("Twilio connected.");
      if (trunk.sip_uri) setSipUriHint(trunk.sip_uri);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not connect Twilio.");
    }
  }

  async function connectWhatsApp() {
    setError("");
    try {
      const connection = await tenantApi<WhatsAppConnection>("/telephony/whatsapp/connect", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          whatsapp_phone_number_id: waPhoneId,
          access_token: waToken,
          name: waName,
          display_e164: waDisplay,
        }),
      });
      setWaToken("");
      setLastWaVerify(connection.webhook_verify_token || "");
      setToast("WhatsApp connected. Copy the webhook URL into Meta.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not connect WhatsApp.");
    }
  }

  async function disable(id: string) {
    await tenantApi(`/telephony/trunks/${id}/disable`, { method: "POST" });
    setToast("Trunk disabled.");
    await load();
  }

  function toggleSid(sid: string) {
    setSelectedSids((current) =>
      current.includes(sid) ? current.filter((value) => value !== sid) : [...current, sid],
    );
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Telephony"
        description="Connect Twilio Elastic SIP, WhatsApp Business voice, or a generic SIP trunk."
      />
      <SettingsNav />

      {sipUriHint ? (
        <Card>
          <CardHeader>
            <CardTitle>LiveKit SIP URI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Twilio Origination must point at this URI. Confirm SIP/RTP ports are reachable from
              the public internet.
            </p>
            <code className="bg-muted block break-all rounded-md px-3 py-2">{sipUriHint}</code>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Connect Twilio</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="twilio-sid">Account SID</Label>
            <Input
              id="twilio-sid"
              value={twilioSid}
              onChange={(event) => setTwilioSid(event.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="twilio-token">Auth Token</Label>
            <Input
              id="twilio-token"
              type="password"
              value={twilioToken}
              onChange={(event) => setTwilioToken(event.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="twilio-name">Trunk name</Label>
            <Input
              id="twilio-name"
              value={twilioName}
              onChange={(event) => setTwilioName(event.target.value)}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="twilio-centre">Contact centre</Label>
            <select
              id="twilio-centre"
              className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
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
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button
              variant="outline"
              onClick={() => void loadTwilioNumbers()}
              disabled={!twilioSid || !twilioToken}
            >
              List numbers
            </Button>
            <Button
              onClick={() => void connectTwilio()}
              disabled={!twilioSid || !twilioToken || !centreId || selectedSids.length === 0}
            >
              Connect Twilio
            </Button>
          </div>
          {twilioNumbers.length > 0 ? (
            <div className="sm:col-span-2 space-y-2">
              <Label>Numbers to attach</Label>
              <div className="space-y-1">
                {twilioNumbers.map((number) => (
                  <label key={number.sid} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedSids.includes(number.sid)}
                      onChange={() => toggleSid(number.sid)}
                    />
                    <span>
                      {number.e164}
                      {number.friendly_name ? ` (${number.friendly_name})` : ""}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connect WhatsApp</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {!waAvailable ? (
            <p className="text-muted-foreground sm:col-span-2 text-sm">
              WhatsApp voice is not enabled for this workspace. Contact your admin if you need
              it turned on.
            </p>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="wa-phone-id">Phone number ID</Label>
            <Input
              id="wa-phone-id"
              value={waPhoneId}
              onChange={(event) => setWaPhoneId(event.target.value)}
              disabled={!waAvailable}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-token">Access token</Label>
            <Input
              id="wa-token"
              type="password"
              value={waToken}
              onChange={(event) => setWaToken(event.target.value)}
              disabled={!waAvailable}
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-display">Display E.164</Label>
            <Input
              id="wa-display"
              value={waDisplay}
              onChange={(event) => setWaDisplay(event.target.value)}
              placeholder="+234..."
              disabled={!waAvailable}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-name">Connection name</Label>
            <Input
              id="wa-name"
              value={waName}
              onChange={(event) => setWaName(event.target.value)}
              disabled={!waAvailable}
            />
          </div>
          <Button
            className="sm:col-span-2 w-fit"
            onClick={() => void connectWhatsApp()}
            disabled={!waAvailable || !waPhoneId || !waToken || !centreId}
          >
            Connect WhatsApp
          </Button>
          {lastWaVerify ? (
            <p className="text-muted-foreground sm:col-span-2 text-sm">
              Verify token (copy into Meta): <code>{lastWaVerify}</code>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Generic SIP trunk</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="trunk-name">Name</Label>
            <Input id="trunk-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trunk-centre">Contact centre</Label>
            <select
              id="trunk-centre"
              className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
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
            <Label htmlFor="trunk-did">First number</Label>
            <Input id="trunk-did" value={did} onChange={(event) => setDid(event.target.value)} />
          </div>
          <Button onClick={() => void createTrunk()} disabled={!name || !centreId}>
            Create trunk
          </Button>
        </CardContent>
      </Card>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Carrier</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Numbers</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {trunks.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">
                No trunks yet.
              </TableCell>
            </TableRow>
          ) : (
            trunks.map((trunk) => (
              <TableRow key={trunk.id}>
                <TableCell>{trunk.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">{trunk.provider || "livekit"}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{trunk.connection_status || trunk.status}</Badge>
                </TableCell>
                <TableCell>{trunk.dids.join(", ") || "—"}</TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => void disable(trunk.id)}>
                    Disable
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>WhatsApp</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Number ID</TableHead>
            <TableHead>Webhook</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {whatsapp.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                No WhatsApp voice connections yet.
              </TableCell>
            </TableRow>
          ) : (
            whatsapp.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  {row.name}
                  {row.display_e164 ? (
                    <span className="text-muted-foreground block text-xs">{row.display_e164}</span>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{row.status}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">{row.whatsapp_phone_number_id}</TableCell>
                <TableCell>
                  <code className="break-all text-xs">{row.webhook_url}</code>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
