"use client";

import { Phone, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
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
type DidRecord = {
  id: string;
  e164: string;
  status: string;
  voice_agent_version_id?: string | null;
  workflow_definition_id?: string | null;
};
type Trunk = {
  id: string;
  name: string;
  status: string;
  provider?: string;
  connection_status?: string;
  sip_uri?: string;
  dids: string[];
  did_records?: DidRecord[];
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

/** "203.0.113.10, 198.51.100.0/24" → list; commas, spaces or new lines. */
const parseAddresses = (text: string) => text.split(/[\s,]+/).filter(Boolean);

export default function TelephonyPage() {
  const [trunks, setTrunks] = useState<Trunk[]>([]);
  const [whatsapp, setWhatsapp] = useState<WhatsAppConnection[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [did, setDid] = useState("");
  const [allowedAddresses, setAllowedAddresses] = useState("");
  const [sipUsername, setSipUsername] = useState("");
  const [sipPassword, setSipPassword] = useState("");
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
  const [agentNames, setAgentNames] = useState<Map<string, string>>(new Map());
  const [routingDid, setRoutingDid] = useState<string | null>(null);
  const [routingBusy, setRoutingBusy] = useState(false);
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
    tenantPage<{ name: string; active_version_id?: string | null }>("/voice-agents?page_size=100")
      .then((rows) => setAgentNames(new Map(rows.filter((r) => r.active_version_id).map((r) => [r.active_version_id as string, r.name]))))
      .catch(() => undefined);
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
          allowed_addresses: parseAddresses(allowedAddresses),
          auth_username: sipUsername.trim(),
          auth_password: sipPassword,
        }),
      });
      setName("");
      setDid("");
      setAllowedAddresses("");
      setSipUsername("");
      setSipPassword("");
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

  async function routeDid(choice: RoutingChoice) {
    if (!routingDid) return;
    setError("");
    setRoutingBusy(true);
    try {
      const body =
        choice.kind === "agent"
          ? { voice_agent_version_id: choice.voice_agent_version_id }
          : choice.kind === "workflow"
            ? { workflow_definition_id: choice.workflow_definition_id }
            : { clear_workflow: true };
      await tenantApi(`/telephony/dids/${routingDid}`, { method: "PATCH", body: JSON.stringify(body) });
      setToast(
        choice.kind === "agent"
          ? "Calls to this number will now be answered by the voice agent."
          : choice.kind === "workflow"
            ? "Calls to this number will now follow the workflow."
            : "Workflow removed. The number uses its voice agent again.",
      );
      setRoutingDid(null);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update how this number is answered.");
    } finally {
      setRoutingBusy(false);
    }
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
        eyebrow="Settings"
        description="Connect Twilio Elastic SIP, WhatsApp Business voice, or a generic SIP trunk. Numbers use a published agent by default; optional workflows can orchestrate the journey."
      />

      {sipUriHint ? (
        <Card className="rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>LiveKit SIP URI</CardTitle>
            <CardDescription>
              Twilio Origination must point at this URI. Confirm SIP/RTP ports are reachable from
              the public internet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <code className="bg-muted block break-all rounded-xl px-3 py-2 text-sm">{sipUriHint}</code>
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Connect Twilio</CardTitle>
          <CardDescription>Bring existing Twilio numbers into a contact centre.</CardDescription>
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
            <Label htmlFor="trunk-centre">Contact centre</Label>
            <Select value={centreId || undefined} onValueChange={setCentreId} disabled={!centres.length}>
              <SelectTrigger id="trunk-centre" className="w-full">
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
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button
              variant="outline"
              onClick={() => void loadTwilioNumbers()}
              disabled={!twilioSid || !twilioToken}
            >
              List numbers
            </Button>
            <Button
              variant="brand"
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

      <Card className="rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Connect WhatsApp</CardTitle>
          <CardDescription>WhatsApp Business voice for the desk and agents.</CardDescription>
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
            variant="brand"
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

      <Card className="rounded-xl shadow-sm">
        <CardHeader>
          <CardTitle>Generic SIP trunk</CardTitle>
          <CardDescription>Point an existing SIP trunk at Kora.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="trunk-name">Name</Label>
            <Input id="trunk-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="whatsapp-centre">Contact centre</Label>
            <Select value={centreId || undefined} onValueChange={setCentreId} disabled={!centres.length}>
              <SelectTrigger id="whatsapp-centre" className="w-full">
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
            <Label htmlFor="trunk-did">First number</Label>
            <Input id="trunk-did" value={did} onChange={(event) => setDid(event.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="trunk-allowed">Carrier IP addresses</Label>
            <Input
              id="trunk-allowed"
              value={allowedAddresses}
              onChange={(event) => setAllowedAddresses(event.target.value)}
              placeholder="203.0.113.10, 198.51.100.0/24"
              aria-describedby="trunk-protection-hint"
            />
            <p id="trunk-protection-hint" className="text-muted-foreground text-xs">
              Required unless you set a SIP username and password below. Without either, anyone who found
              the trunk could call your agent.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trunk-username">SIP username</Label>
            <Input id="trunk-username" autoComplete="off" value={sipUsername} onChange={(event) => setSipUsername(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trunk-password">SIP password</Label>
            <Input id="trunk-password" type="password" autoComplete="new-password" value={sipPassword} onChange={(event) => setSipPassword(event.target.value)} />
          </div>
          <Button
            variant="brand"
            className="self-end"
            onClick={() => void createTrunk()}
            disabled={!name || !centreId || !(parseAddresses(allowedAddresses).length || (sipUsername.trim() && sipPassword))}
          >
            <Plus size={16} /> Create trunk
          </Button>
        </CardContent>
      </Card>

      {error ? <p className="text-sm text-critical">{error}</p> : null}

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Trunks</h2>
        <ListShell
          rows={trunks}
          searchPlaceholder="Search trunks…"
          emptyTitle="No trunks yet"
          emptyDescription="Connect Twilio or create a generic SIP trunk to start receiving calls."
          columns={[
            {
              key: "name",
              header: "Name",
              sticky: true,
              searchValue: (row) => row.name,
              cell: (row) => (
                <span className="inline-flex items-center gap-2">
                  <Phone size={14} className="text-muted-foreground" />
                  {row.name}
                </span>
              ),
            },
            {
              key: "carrier",
              header: "Carrier",
              searchValue: (row) => row.provider || "livekit",
              cell: (row) => <Badge variant="outline">{row.provider || "livekit"}</Badge>,
            },
            {
              key: "status",
              header: "Status",
              searchValue: (row) => row.connection_status || row.status,
              cell: (row) => <StatusBadge status={row.connection_status || row.status} />,
            },
            {
              key: "numbers",
              header: "Numbers",
              searchValue: (row) => row.dids.join(" "),
              cell: (row) => row.dids.join(", ") || "—",
            },
            {
              key: "actions",
              header: "",
              cell: (row) => (
                <Button variant="outline" size="sm" onClick={() => void disable(row.id)}>
                  Disable
                </Button>
              ),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Inbound numbers</h2>
        <ListShell
          rows={trunks.flatMap((trunk) =>
            (trunk.did_records ?? []).map((did) => ({ ...did, trunk_name: trunk.name })),
          )}
          searchPlaceholder="Search numbers…"
          emptyTitle="No numbers yet"
          emptyDescription="Attach a DID to a trunk, then bind a published agent (simple) or an optional workflow."
          columns={[
            {
              key: "e164",
              header: "Number",
              sticky: true,
              searchValue: (row) => row.e164,
              cell: (row) => <span className="font-mono text-sm">{row.e164}</span>,
            },
            {
              key: "trunk",
              header: "Trunk",
              searchValue: (row) => row.trunk_name,
              cell: (row) => row.trunk_name,
            },
            {
              key: "mode",
              header: "Answered by",
              searchValue: (row) => (row.workflow_definition_id ? "orchestrated" : "simple"),
              cell: (row) => (
                <Badge variant="outline">
                  {row.workflow_definition_id ? "Workflow" : row.voice_agent_version_id ? "Voice agent" : "Nothing yet"}
                </Badge>
              ),
            },
            {
              key: "agent",
              header: "Voice agent",
              searchValue: (row) => agentNames.get(row.voice_agent_version_id ?? "") || "",
              cell: (row) =>
                row.voice_agent_version_id ? (
                  (agentNames.get(row.voice_agent_version_id) ?? "Published agent")
                ) : (
                  <span className="text-degraded">Not assigned. Calls won’t be answered.</span>
                ),
            },
            {
              key: "actions",
              header: "",
              cell: (row) => (
                <Button variant={row.voice_agent_version_id || row.workflow_definition_id ? "outline" : "default"} size="sm" onClick={() => setRoutingDid(row.id)}>
                  {row.voice_agent_version_id || row.workflow_definition_id ? "Change" : "Assign agent"}
                </Button>
              ),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">WhatsApp voice</h2>
        <ListShell
          rows={whatsapp}
          searchPlaceholder="Search WhatsApp connections…"
          emptyTitle="No WhatsApp voice connections"
          emptyDescription="Connect WhatsApp Business voice above when it is enabled for this workspace."
          columns={[
            {
              key: "name",
              header: "WhatsApp",
              sticky: true,
              searchValue: (row) => `${row.name} ${row.display_e164}`,
              cell: (row) => (
                <span>
                  {row.name}
                  {row.display_e164 ? (
                    <span className="text-muted-foreground block text-xs">{row.display_e164}</span>
                  ) : null}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              searchValue: (row) => row.status,
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: "number",
              header: "Number ID",
              searchValue: (row) => row.whatsapp_phone_number_id,
              cell: (row) => (
                <span className="font-mono text-xs">{row.whatsapp_phone_number_id}</span>
              ),
            },
            {
              key: "webhook",
              header: "Webhook",
              searchValue: (row) => row.webhook_url,
              cell: (row) => <code className="break-all text-xs">{row.webhook_url}</code>,
            },
          ]}
        />
      </div>

      <RoutingDialog
        open={routingDid !== null}
        onOpenChange={(open) => !open && setRoutingDid(null)}
        title="Who answers this number?"
        description="Pick a published voice agent to answer calls directly, or a workflow if you need steps like ID checks and approvals first."
        busy={routingBusy}
        onSave={routeDid}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
