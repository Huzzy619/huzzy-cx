"use client";

import { ArrowRight, Fingerprint, KeyRound, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { CodeInput } from "@/components/totp-setup";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ApiError, api, type MfaMethod, type TokenResponse } from "@/lib/api";
import { METHOD_LABELS, usePasskeySupport } from "@/lib/mfa";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session";

const METHOD_ICONS: Record<MfaMethod, typeof KeyRound> = {
  totp: KeyRound,
  email: Mail,
  sms: MessageSquare,
  passkey: Fingerprint,
};

type SendResult = { sent: boolean; method: string; destination: string; resend_in: number };

export default function MfaVerifyPage() {
  const router = useRouter();
  const pending = useSessionStore((state) => state.pendingMfa);
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const passkeysSupported = usePasskeySupport();
  const methods = pending?.methods ?? [];
  const [method, setMethod] = useState<MfaMethod | null>(
    pending?.defaultMethod ?? methods[0] ?? null,
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<Partial<Record<MfaMethod, string>>>({});
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!pending) router.replace("/login");
  }, [pending, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function finish(tokens: TokenResponse) {
    if (!pending) return;
    router.push(await completeAuthentication(tokens, pending.destination));
  }

  function fail(caught: unknown, fallback: string) {
    setError(caught instanceof ApiError ? caught.message : fallback);
  }

  async function sendCode(target: "email" | "sms") {
    if (!pending) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await api<SendResult>("/api/v1/auth/mfa/send", {
        method: "POST",
        body: JSON.stringify({ temp_token: pending.tempToken, method: target }),
      });
      setSentTo((current) => ({ ...current, [target]: result.destination }));
      setCooldown(result.resend_in || 30);
    } catch (caught) {
      fail(caught, "Could not send a code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitCode(event: React.FormEvent) {
    event.preventDefault();
    if (!pending || !method) return;
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify({ temp_token: pending.tempToken, method, code }),
      });
      await finish(tokens);
    } catch (caught) {
      fail(caught, "Verification failed.");
      setCode("");
    } finally {
      setSubmitting(false);
    }
  }

  async function usePasskey() {
    if (!pending) return;
    setSubmitting(true);
    setError("");
    try {
      const { startAuthentication } = await import("@simplewebauthn/browser");
      const options = await api<Record<string, unknown>>("/api/v1/auth/mfa/passkey/options", {
        method: "POST",
        body: JSON.stringify({ temp_token: pending.tempToken }),
      });
      const credential = await startAuthentication({
        optionsJSON: options as unknown as Parameters<
          typeof startAuthentication
        >[0]["optionsJSON"],
      });
      const tokens = await api<TokenResponse>("/api/v1/auth/mfa/passkey/verify", {
        method: "POST",
        body: JSON.stringify({ temp_token: pending.tempToken, credential }),
      });
      await finish(tokens);
    } catch (caught) {
      fail(caught, "Passkey sign-in was cancelled or failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function choose(next: MfaMethod) {
    setMethod(next);
    setCode("");
    setError("");
  }

  const codeTarget = method === "email" || method === "sms" ? method : null;
  const destination =
    method === "email" ? pending?.maskedEmail : method === "sms" ? pending?.maskedPhone : null;
  const awaitingSend = codeTarget !== null && !sentTo[codeTarget];

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <ShieldCheck size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          TWO-FACTOR VERIFICATION
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Confirm it&apos;s you.
        </h1>
        <p className="text-muted-foreground mb-5 text-xs leading-relaxed">
          {method === "totp" && "Enter the 6-digit code from your authenticator app."}
          {method === "passkey" && "Use the passkey saved on this device or your security key."}
          {codeTarget &&
            (sentTo[codeTarget]
              ? `We sent a 6-digit code to ${sentTo[codeTarget]}.`
              : `We'll send a one-time code to ${destination ?? "your " + codeTarget}.`)}
        </p>

        {methods.length > 1 ? (
          <div role="tablist" className="bg-secondary/60 mb-5 grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border/70 p-1">
            {methods.map((item) => {
              const Icon = METHOD_ICONS[item];
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={method === item}
                  onClick={() => choose(item)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-md px-2 py-2 text-[11px] font-semibold transition-colors",
                    method === item
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon size={15} />
                  {METHOD_LABELS[item].replace(" code", "")}
                </button>
              );
            })}
          </div>
        ) : null}

        {method === "passkey" ? (
          <>
            {!passkeysSupported ? (
              <p className="text-destructive mb-3 text-xs">
                This browser doesn&apos;t support passkeys. Choose another method.
              </p>
            ) : null}
            {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
            <Button
              className="h-11 w-full"
              size="lg"
              onClick={usePasskey}
              disabled={submitting || !passkeysSupported}
            >
              <Fingerprint size={16} /> {submitting ? "Waiting for passkey…" : "Use passkey"}
            </Button>
          </>
        ) : awaitingSend && codeTarget ? (
          <>
            {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
            <Button
              className="h-11 w-full"
              size="lg"
              onClick={() => sendCode(codeTarget)}
              disabled={submitting}
            >
              {submitting ? "Sending…" : codeTarget === "email" ? "Email me a code" : "Text me a code"}
            </Button>
          </>
        ) : method ? (
          <form onSubmit={submitCode}>
            <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              6-digit code
            </Label>
            <CodeInput id="code" value={code} onChange={setCode} autoFocus />
            {error ? <p className="text-destructive mt-2 text-xs">{error}</p> : null}
            <Button
              className="mt-5 h-11 w-full"
              size="lg"
              type="submit"
              disabled={code.length !== 6 || submitting}
            >
              {submitting ? "Verifying…" : "Verify code"} <ArrowRight size={16} />
            </Button>
            {codeTarget ? (
              <button
                type="button"
                onClick={() => sendCode(codeTarget)}
                disabled={submitting || cooldown > 0}
                className="text-brand disabled:text-muted-foreground mt-3 w-full text-center text-xs font-semibold hover:underline disabled:no-underline"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </button>
            ) : null}
          </form>
        ) : (
          <p className="text-destructive text-xs">
            No verification method is available. Contact your workspace admin.
          </p>
        )}
      </Card>
    </AuthShell>
  );
}
