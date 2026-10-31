"use client";

import { ArrowRight, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { passwordValid } from "@/lib/password";

export default function AcceptInvitePage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const valid = passwordValid(password);

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <UserRound size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          YOU&apos;VE BEEN INVITED
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Join Northstar Financial.
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          Amaka Nwosu invited you as a <b className="text-foreground">Supervisor</b>. Set a password
          to activate your account.
        </p>

        <div className="bg-secondary/60 mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border/70 p-3">
          <div>
            <b className="block text-sm">Amaka Nwosu</b>
            <small className="text-muted-foreground text-xs">Invited you</small>
          </div>
          <div>
            <b className="block text-sm">Supervisor</b>
            <small className="text-muted-foreground text-xs">Your role</small>
          </div>
        </div>

        <Label htmlFor="password" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
          Choose a password
        </Label>
        <PasswordField id="password" value={password} onChange={setPassword} showStrength />

        <Button
          className="mt-5 h-11 w-full"
          size="lg"
          disabled={!valid}
          onClick={() => router.push("/app/setup")}
        >
          Accept &amp; set up workspace <ArrowRight size={16} />
        </Button>
        <p className="text-muted-foreground mt-4 text-center text-xs">
          Prototype invite · no password is stored and no email is sent.
        </p>
      </Card>
    </AuthShell>
  );
}
