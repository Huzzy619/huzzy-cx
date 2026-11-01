"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api, type TokenResponse } from "@/lib/api";
import { secretFromOtpAuth } from "@/lib/roles";
import { useSessionStore } from "@/stores/session";

export default function MfaVerifyPage() {
  const router = useRouter();
  const pending = useSessionStore((state) => state.pendingMfa);
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const secret = secretFromOtpAuth(pending?.otpauthUri ?? null);
  const valid = code.length === 6;

  useEffect(() => {
    if (!pending) router.replace("/login");
  }, [pending, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!pending) return;
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/mfa/verify", {
        method: "POST",
        body: JSON.stringify({ temp_token: pending.tempToken, totp_code: code }),
      });
      router.push(await completeAuthentication(tokens, pending.destination));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Verification failed.");
    } finally {
      setSubmitting(false);
    }
  }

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
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {pending?.enrollmentRequired
            ? "Add this key to your authenticator app, then enter the 6-digit code."
            : "Enter the code from your authenticator app."}
        </p>

        {pending?.enrollmentRequired && secret ? (
          <div className="bg-secondary/60 mb-5 rounded-xl border border-border/70 p-3">
            <p className="text-muted-foreground text-[11px] font-semibold tracking-wide">
              ONE-TIME SETUP KEY
            </p>
            <p className="mt-1 font-mono text-sm break-all">{secret}</p>
          </div>
        ) : null}

        <form onSubmit={submit}>
          <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
            6-digit authenticator code
          </Label>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mb-5 h-11 rounded-lg text-center text-lg tracking-[0.35em]"
          />
          {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
          <Button className="h-11 w-full" size="lg" type="submit" disabled={!valid || submitting}>
            {submitting ? "Verifying…" : "Verify code"} <ArrowRight size={16} />
          </Button>
        </form>
      </Card>
    </AuthShell>
  );
}
