"use client";

import { ArrowRight, Check, MailCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { CodeInput } from "@/components/totp-setup";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

function VerifyEmail() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const principal = useSessionStore((state) => state.principal);
  const [email, setEmail] = useState(params.get("email") ?? principal?.email ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [verified, setVerified] = useState(false);
  const signedIn = Boolean(principal);

  useEffect(() => {
    if (!email && principal?.email) setEmail(principal.email);
  }, [email, principal?.email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api<{ status: string }>("/api/v1/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), code }),
      });
      setVerified(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That code didn't match.");
      setCode("");
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    try {
      const result = await api<{ status: string }>("/api/v1/auth/email/verify/send", {
        method: "POST",
      });
      if (result.status === "already_verified") {
        setVerified(true);
        return;
      }
      setNotice("A new code is on its way.");
      setCooldown(60);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not resend the code.");
    }
  }

  const continueTo = next ?? (signedIn ? "/app" : "/login");

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          {verified ? <Check size={20} /> : <MailCheck size={20} />}
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          {verified ? "EMAIL VERIFIED" : "VERIFY YOUR EMAIL"}
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {verified ? "Thanks for confirming." : "Check your inbox."}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {verified
            ? "Your email is verified. We'll use it for sign-in alerts, billing and password resets."
            : `We sent a 6-digit code to ${email || "your work email"}. It expires in 10 minutes.`}
        </p>

        {verified ? (
          <Button className="h-11 w-full" size="lg" onClick={() => router.replace(continueTo)}>
            Continue <ArrowRight size={16} />
          </Button>
        ) : (
          <form onSubmit={submit}>
            {!params.get("email") && !principal?.email ? (
              <>
                <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                  Work email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mb-4 h-11 rounded-lg"
                  required
                />
              </>
            ) : null}
            <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Verification code
            </Label>
            <CodeInput id="code" value={code} onChange={setCode} autoFocus />
            {error ? <p className="text-destructive mt-2 text-xs">{error}</p> : null}
            {notice ? <p className="text-brand mt-2 text-xs">{notice}</p> : null}
            <Button
              className="mt-5 h-11 w-full"
              size="lg"
              type="submit"
              disabled={code.length !== 6 || !email.includes("@") || submitting}
            >
              {submitting ? "Verifying…" : "Verify email"} <ArrowRight size={16} />
            </Button>
            {signedIn ? (
              <button
                type="button"
                onClick={() => void resend()}
                disabled={cooldown > 0}
                className="text-brand disabled:text-muted-foreground mt-3 w-full text-center text-xs font-semibold hover:underline disabled:no-underline"
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </button>
            ) : null}
            {next ? (
              <button
                type="button"
                onClick={() => router.replace(next)}
                className="text-muted-foreground hover:text-foreground mt-2 w-full text-center text-xs"
              >
                I&apos;ll do this later
              </button>
            ) : null}
          </form>
        )}
      </Card>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
