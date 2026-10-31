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

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const valid = step === 1 ? email.includes("@") : true;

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
            ? "Enter the email for your workspace and we'll send a reset link."
            : `If an account exists for ${email}, we sent a 6-digit reset code and link.`}
        </p>

        {step === 1 ? (
          <>
            <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Work email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mb-5 h-11 rounded-lg"
            />
            <Button className="h-11 w-full" size="lg" disabled={!valid} onClick={() => setStep(2)}>
              Send reset link <ArrowRight size={16} />
            </Button>
            <p className="text-muted-foreground mt-4 text-center text-xs">
              Remembered it?{" "}
              <Link href="/login" className="text-brand font-semibold hover:underline">
                Back to sign in
              </Link>
            </p>
          </>
        ) : (
          <>
            <Button
              className="h-11 w-full"
              size="lg"
              onClick={() =>
                router.push(`/reset-password?email=${encodeURIComponent(email)}`)
              }
            >
              Open reset link (demo) <ArrowRight size={16} />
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
        <p className="text-muted-foreground mt-4 text-center text-xs">
          Prototype flow · no email is sent.
        </p>
      </Card>
    </AuthShell>
  );
}
