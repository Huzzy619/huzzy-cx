"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Fingerprint,
  KeyRound,
  Mail,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { CodeFactorSetup, TotpSetup } from "@/components/totp-setup";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, type MfaMethod } from "@/lib/api";
import { METHOD_LABELS, mfaApi, registerPasskey, usePasskeySupport } from "@/lib/mfa";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session";

const OPTIONS: { method: MfaMethod; icon: typeof KeyRound; blurb: string; recommended?: boolean }[] =
  [
    {
      method: "totp",
      icon: KeyRound,
      blurb: "Codes from Google Authenticator, 1Password or Authy. Works offline.",
      recommended: true,
    },
    {
      method: "passkey",
      icon: Fingerprint,
      blurb: "Face ID, Touch ID, Windows Hello or a security key. Phishing-resistant.",
    },
    { method: "email", icon: Mail, blurb: "A one-time code sent to your work email." },
    { method: "sms", icon: MessageSquare, blurb: "A one-time code texted to your phone." },
  ];

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/app";
}

function SetupMfa() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const status = useSessionStore((state) => state.status);
  const restore = useSessionStore((state) => state.restore);
  const principal = useSessionStore((state) => state.principal);
  const passkeysSupported = usePasskeySupport();
  const [method, setMethod] = useState<MfaMethod | null>(null);
  const [snoozeOptions, setSnoozeOptions] = useState<number[]>([1, 3, 7, 14]);
  const [snoozeDays, setSnoozeDays] = useState(7);
  const [passkeyName, setPasskeyName] = useState("This device");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (status === "unknown") void restore();
    if (status === "anonymous") router.replace("/login");
  }, [restore, router, status]);

  useEffect(() => {
    if (status !== "ready") return;
    mfaApi
      .status()
      .then((data) => {
        if (data.enabled) router.replace(next);
        if (data.snooze_options.length) {
          setSnoozeOptions(data.snooze_options);
          if (!data.snooze_options.includes(7)) setSnoozeDays(data.snooze_options[0]);
        }
      })
      .catch(() => undefined);
  }, [next, router, status]);

  async function snooze() {
    setBusy(true);
    setError("");
    try {
      await mfaApi.snooze(snoozeDays);
      router.replace(next);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save your choice.");
      setBusy(false);
    }
  }

  async function addPasskey() {
    setBusy(true);
    setError("");
    try {
      await registerPasskey(passkeyName.trim() || "Passkey");
      setDone(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Passkey setup was cancelled.");
    } finally {
      setBusy(false);
    }
  }

  if (status !== "ready") {
    return (
      <div className="text-muted-foreground grid h-svh place-items-center text-sm">
        Checking your session…
      </div>
    );
  }

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          {done ? <Check size={20} /> : <ShieldCheck size={20} />}
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          {done ? "TWO-FACTOR ENABLED" : "PROTECT YOUR ACCOUNT"}
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {done ? "You're all set." : "Turn on two-factor sign-in."}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {done
            ? "We'll ask for your second factor whenever you sign in. You can add more methods in Settings → Security."
            : `${principal?.organisationName ?? "Your workspace"} handles customer conversations and payments. A second step at sign-in keeps someone with your password out.`}
        </p>

        {done ? (
          <Button className="h-11 w-full" size="lg" onClick={() => router.replace(next)}>
            Continue to workspace <ArrowRight size={16} />
          </Button>
        ) : method === null ? (
          <>
            <div className="grid gap-2">
              {OPTIONS.map((option) => {
                const disabled = option.method === "passkey" && !passkeysSupported;
                return (
                  <button
                    key={option.method}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setError("");
                      setMethod(option.method);
                    }}
                    className="hover:border-brand/60 flex items-start gap-3 rounded-xl border border-border/80 p-3 text-left transition-colors disabled:opacity-50"
                  >
                    <span className="bg-secondary text-foreground grid size-9 shrink-0 place-items-center rounded-lg">
                      <option.icon size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {METHOD_LABELS[option.method]}
                        {option.recommended ? (
                          <span className="bg-brand/10 text-brand rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide">
                            RECOMMENDED
                          </span>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                        {disabled ? "Not supported in this browser." : option.blurb}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 border-t border-border/70 pt-5">
              <p className="text-muted-foreground mb-2 text-[11.5px] font-bold">Not right now?</p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {snoozeOptions.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setSnoozeDays(days)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      snoozeDays === days
                        ? "border-brand bg-brand/10 text-brand"
                        : "text-muted-foreground border-border/80 hover:text-foreground",
                    )}
                  >
                    {days === 1 ? "1 day" : `${days} days`}
                  </button>
                ))}
              </div>
              {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
              <Button
                variant="outline"
                className="h-10 w-full"
                onClick={snooze}
                disabled={busy}
              >
                Remind me in {snoozeDays === 1 ? "1 day" : `${snoozeDays} days`}
              </Button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setMethod(null)}
              className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-xs font-semibold"
            >
              <ArrowLeft size={13} /> Choose a different method
            </button>
            {method === "totp" ? <TotpSetup onDone={() => setDone(true)} /> : null}
            {method === "email" || method === "sms" ? (
              <CodeFactorSetup
                method={method}
                defaultPhone={principal?.phoneNumber}
                onDone={() => setDone(true)}
              />
            ) : null}
            {method === "passkey" ? (
              <>
                <Label
                  htmlFor="passkey-name"
                  className="text-muted-foreground mb-1.5 text-[11.5px] font-bold"
                >
                  Passkey name
                </Label>
                <Input
                  id="passkey-name"
                  value={passkeyName}
                  onChange={(event) => setPasskeyName(event.target.value)}
                  className="mb-4 h-11 rounded-lg"
                />
                {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
                <Button className="h-11 w-full" size="lg" onClick={addPasskey} disabled={busy}>
                  <Fingerprint size={16} /> {busy ? "Waiting for device…" : "Create passkey"}
                </Button>
              </>
            ) : null}
          </>
        )}
      </Card>
    </AuthShell>
  );
}

export default function SetupMfaPage() {
  return (
    <Suspense>
      <SetupMfa />
    </Suspense>
  );
}
