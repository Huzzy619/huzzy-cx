"use client";

import { ArrowRight, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { passwordValid } from "@/lib/password";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;
  const valid = passwordValid(password) && !mismatch;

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
          This reset link carries a one-time token
          {params.get("email") ? ` for ${params.get("email")}` : ""}. Pick a new password to
          continue.
        </p>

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

        <Button
          className="mt-5 h-11 w-full"
          size="lg"
          disabled={!valid}
          onClick={() => router.push("/login")}
        >
          Save new password <ArrowRight size={16} />
        </Button>
        <p className="text-muted-foreground mt-4 text-center text-xs">
          Didn&apos;t get a link?{" "}
          <Link href="/forgot-password" className="text-brand font-semibold hover:underline">
            Request another reset
          </Link>
        </p>
        <p className="text-muted-foreground mt-2 text-center text-xs">
          Prototype flow · no password is stored.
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
