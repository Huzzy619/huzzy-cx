"use client";

import { ArrowRight, KeyRound, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const valid = email.includes("@");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await api<{ status: string }>("/api/v1/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setStep(2);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send reset instructions.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          {step === 1 ? <KeyRound size={20} /> : <MailCheck size={20} />}
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          {step === 1 ? "RESET YOUR PASSWORD" : "RESET LINK SENT"}
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {step === 1 ? "Forgot your password?" : "Check your email."}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {step === 1
            ? "Enter the email for your workspace and we'll send a reset link and code."
            : `If an account exists for ${email}, we sent a reset link and a 6-digit code. Both expire in 10 minutes.`}
        </p>

        {step === 1 ? (
          <form onSubmit={submit}>
            <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Work email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mb-5 h-11 rounded-lg"
              required
            />
            {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
            <Button className="h-11 w-full" size="lg" type="submit" disabled={!valid || submitting}>
              {submitting ? "Sending…" : "Send reset link"} <ArrowRight size={16} />
            </Button>
            <p className="text-muted-foreground mt-4 text-center text-xs">
              Remembered it?{" "}
              <Link href="/login" className="text-brand font-semibold hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        ) : (
          <>
            <Button
              className="h-11 w-full"
              size="lg"
              onClick={() => router.push(`/reset-password?email=${encodeURIComponent(email)}`)}
            >
              I have a code <ArrowRight size={16} />
            </Button>
            <button
              type="button"
              className="text-brand mt-3 w-full text-center text-xs font-semibold hover:underline"
              onClick={() => setStep(1)}
            >
              Use a different email
            </button>
          </>
        )}
      </Card>
    </AuthShell>
  );
}
