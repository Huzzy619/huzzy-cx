"use client";

import { ArrowRight, Fingerprint, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function MfaVerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const valid = code.replace(/\D/g, "").length === 6;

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
          Enter the code from your authenticator app, or verify with a security key.
        </p>

        <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
          6-digit authenticator code
        </Label>
        <Input
          id="code"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="mb-5 h-11 rounded-lg text-center text-lg tracking-[0.35em]"
        />

        <Button
          className="h-11 w-full"
          size="lg"
          disabled={!valid}
          onClick={() => router.push("/select-organisation")}
        >
          Verify code <ArrowRight size={16} />
        </Button>

        <Button
          variant="outline"
          className="mt-3 h-11 w-full"
          onClick={() => router.push("/select-organisation")}
        >
          <Fingerprint size={16} /> Use a passkey or security key
        </Button>

        <p className="text-muted-foreground mt-4 flex items-center justify-center gap-1.5 text-center text-xs">
          <ShieldCheck size={13} /> MFA is enforced on first authentication. No code is checked in
          this prototype.
        </p>
      </Card>
    </AuthShell>
  );
}
