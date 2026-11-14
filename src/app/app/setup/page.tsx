"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  MessageSquare,
  PhoneCall,
  RadioTower,
  UploadCloud,
  UserPlus,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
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
import { cn } from "@/lib/utils";
import { landingFor } from "@/stores/persona";

const steps = [
  { id: 1, title: "Telephony", icon: PhoneCall },
  { id: 2, title: "Digital channel", icon: MessageSquare },
  { id: 3, title: "Prepaid wallet", icon: CreditCard },
  { id: 4, title: "Team invites", icon: UserPlus },
];

const telephonyOptions = [
  { id: "twilio", title: "Connect Twilio trunk", detail: "Use numbers you already own", icon: RadioTower },
  { id: "byoc", title: "Bring your own SIP", detail: "Point an existing SIP trunk at Kora", icon: RadioTower },
  { id: "did", title: "Buy a virtual number", detail: "Provision a new DID in seconds", icon: Zap },
];

const inviteSeed = [
  { id: "i-1", name: "Amaka Nwosu", role: "Supervisor" },
  { id: "i-2", name: "Ibrahim Adeyinka", role: "Agent" },
];

export default function SetupWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [telephony, setTelephony] = useState("twilio");
  const [number, setNumber] = useState("+44 20 7946 0101");
  const [whatsapp, setWhatsapp] = useState(false);
  const [topup, setTopup] = useState(25000);
  const [invites, setInvites] = useState(inviteSeed);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Agent");
  const [toast, setToast] = useState("");

  function addInvite() {
    if (!inviteEmail.includes("@")) return;
    setInvites((current) => [
      ...current,
      { id: `i-${Date.now()}`, name: inviteEmail.split("@")[0], role: inviteRole },
    ]);
    setInviteEmail("");
  }

  function finish() {
    router.push(landingFor("supervisor"));
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Set up your workspace"
        description="Connect your channels, fund your wallet and invite your team. You can change any of this later."
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        Fast-track configuration · Step {step} of 4
      </p>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map(({ id, title, icon: Icon }) => (
          <li
            key={id}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-center",
              id === step && "border-brand/40 bg-brand/5",
              id < step && "border-emerald-300/50 bg-emerald-500/5",
            )}
          >
            <span
              className={cn(
                "grid size-8 place-items-center rounded-full border text-sm",
                id === step && "border-brand bg-brand/10 text-brand",
                id < step &&
                  "border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                id > step && "text-muted-foreground",
              )}
            >
              {id < step ? <Check size={14} /> : <Icon size={15} />}
            </span>
            <span className="text-xs font-medium">{title}</span>
          </li>
        ))}
      </ol>

      <Card>
        {step === 1 ? (
          <>
            <CardHeader>
              <CardTitle>Telephony channel</CardTitle>
              <CardDescription>How inbound and outbound calls are routed</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {telephonyOptions.map(({ id, title, detail, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTelephony(id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                      telephony === id
                        ? "border-brand/40 bg-brand/5"
                        : "hover:bg-muted/50",
                    )}
                  >
                    <span className="bg-muted text-muted-foreground grid size-9 place-items-center rounded-lg">
                      <Icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{title}</span>
                      <span className="text-muted-foreground block text-xs">{detail}</span>
                    </span>
                    {telephony === id ? (
                      <Check size={16} className="text-brand shrink-0" />
                    ) : null}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-number">First inbound number</Label>
                <Input
                  id="setup-number"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                />
              </div>
            </CardContent>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <CardHeader>
              <CardTitle>Digital channel</CardTitle>
              <CardDescription>
                Connect WhatsApp messaging or a custom chat webhook. Voice WhatsApp stays in Telephony.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <button
                type="button"
                onClick={() => setWhatsapp(!whatsapp)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                  whatsapp ? "border-brand/40 bg-brand/5" : "hover:bg-muted/50",
                )}
              >
                <span className="grid size-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <MessageSquare size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">WhatsApp messaging</span>
                  <span className="text-muted-foreground block text-xs">
                    Meta Cloud API · chat (not voice)
                  </span>
                </span>
                {whatsapp ? <Check size={16} className="text-brand shrink-0" /> : null}
              </button>
              <p className="text-muted-foreground text-sm">
                {whatsapp
                  ? "Marked for messaging. Finish setup, then add credentials under Settings → Messaging."
                  : "Select WhatsApp messaging, or open Settings → Messaging for custom chat webhooks."}
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => router.push("/app/settings/messaging")}
              >
                Open messaging settings
                <ArrowRight size={14} className="ml-1" />
              </Button>
            </CardContent>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <CardHeader>
              <CardTitle>Prepaid wallet</CardTitle>
              <CardDescription>Fund usage for minutes, messages and AI resolutions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {[25000, 100000, 250000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setTopup(amount)}
                    className={cn(
                      "rounded-xl border px-3 py-4 text-center text-sm font-semibold transition-colors",
                      topup === amount
                        ? "border-brand/40 bg-brand/5 text-brand"
                        : "hover:bg-muted/50",
                    )}
                  >
                    ₦{amount.toLocaleString()}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground text-sm">
                Top up. This initial charge is simulated in the prototype.
              </p>
            </CardContent>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <CardHeader>
              <CardTitle>Invite your team</CardTitle>
              <CardDescription>Add members by email or upload a CSV</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Input
                  className="min-w-[160px] flex-1"
                  placeholder="name@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger className="w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Agent", "Supervisor", "Designer", "Developer", "Admin"].map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={addInvite}>
                  <UserPlus size={14} /> Add
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setToast("CSV upload simulated in this preview.")}
                >
                  <UploadCloud size={14} /> Upload CSV
                </Button>
              </div>
              <div className="divide-y rounded-xl border">
                {invites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                  >
                    <span className="font-medium">{invite.name}</span>
                    <Badge variant="secondary">{invite.role}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </>
        ) : null}
      </Card>

      <div className="flex items-center justify-between gap-3">
        {step > 1 ? (
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            <ArrowLeft size={14} /> Back
          </Button>
        ) : (
          <span />
        )}
        {step < 4 ? (
          <Button onClick={() => setStep(step + 1)}>
            Continue <ArrowRight size={14} />
          </Button>
        ) : (
          <Button onClick={finish}>
            Finish setup <ArrowRight size={14} />
          </Button>
        )}
      </div>
      <p className="text-muted-foreground text-center text-xs">
        Prototype wizard · nothing is provisioned, charged or sent.
      </p>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
