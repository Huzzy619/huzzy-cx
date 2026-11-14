"use client";

import { ArrowRight, Check, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { PasswordField } from "@/components/password-field";
import { CodeInput } from "@/components/totp-setup";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api } from "@/lib/api";
import { passwordValid } from "@/lib/password";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const mismatch = confirm.length > 0 && confirm !== password;
  const proof = token ? true : email.includes("@") && code.length === 6;
  const valid = proof && passwordValid(password) && confirm === password;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api<{ status: string }>("/api/v1/auth/password/reset", {
        method: "POST",
        body: JSON.stringify(
          token
            ? { token, new_password: password }
            : { email: email.trim(), code, new_password: password },
        ),
      });
      setDone(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not reset the password.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell>
        <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
          <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
            <Check size={20} />
          </span>
          <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
            PASSWORD UPDATED
          </p>
          <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
            You&apos;re back in.
          </h1>
          <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
            Your new password is saved and every other session was signed out. Sign in to
            continue.
          </p>
          <Button className="h-11 w-full" size="lg" onClick={() => router.push("/login")}>
            Go to sign in <ArrowRight size={16} />
          </Button>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <KeyRound size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          CHOOSE A NEW PASSWORD
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Reset your password.
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {token
            ? "Your reset link is valid. Pick a new password to continue."
            : "Enter the 6-digit code from the reset email, then pick a new password."}
        </p>

        <form onSubmit={submit}>
          {!token ? (
            <>
              <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                Work email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mb-4 h-11 rounded-lg"
                required
              />
              <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                Reset code
              </Label>
              <CodeInput id="code" value={code} onChange={setCode} />
              <div className="mb-4" />
            </>
          ) : null}

          <Label htmlFor="password" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
            New password
          </Label>
          <PasswordField id="password" value={password} onChange={setPassword} showStrength />

          <Label
            htmlFor="confirm"
            className="text-muted-foreground mt-4 mb-1.5 text-[11.5px] font-bold"
          >
            Confirm new password
          </Label>
          <PasswordField
            id="confirm"
            value={confirm}
            onChange={setConfirm}
            placeholder="Re-enter your new password"
          />
          {mismatch && (
            <p className="text-destructive mt-2 text-xs font-medium">Passwords don&apos;t match yet.</p>
          )}
          {error ? <p className="text-destructive mt-3 text-xs">{error}</p> : null}

          <Button className="mt-5 h-11 w-full" size="lg" type="submit" disabled={!valid || submitting}>
            {submitting ? "Saving…" : "Save new password"} <ArrowRight size={16} />
          </Button>
        </form>
        <p className="text-muted-foreground mt-4 text-center text-xs">
          Link expired?{" "}
          <Link href="/forgot-password" className="text-brand font-semibold hover:underline">
            Request another reset
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
