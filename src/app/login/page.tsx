"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

export default function LoginPage() {
  const [password, setPassword] = useState("");

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <ShieldCheck size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          WELCOME BACK
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Good to see you.
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          Sign in to your Kora CX workspace to continue.
        </p>

        <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
          Work email
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="you@company.com"
          className="h-11 rounded-lg text-sm"
        />

        <Label
          htmlFor="password"
          className="text-muted-foreground mt-4 mb-1.5 text-[11.5px] font-bold"
        >
          Password
        </Label>
        <PasswordInput
          id="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          className="h-11 rounded-lg text-sm"
        />

        <Link
          href="/forgot-password"
          className="text-brand mt-2.5 mb-5 ml-auto block w-fit text-xs hover:underline"
        >
          Forgot password?
        </Link>

        <Button asChild className="h-11 w-full" size="lg">
          <Link href="/select-organisation">
            Continue to workspace <ArrowRight size={16} />
          </Link>
        </Button>

        <p className="text-muted-foreground mt-4 text-center text-xs">
          New to Kora CX?{" "}
          <Link href="/register" className="text-brand font-semibold hover:underline">
            Create an account
          </Link>
        </p>
        <p className="text-muted-foreground mt-3 text-center text-xs">
          Prototype sign-in · Continue opens the illustrative workspace.
        </p>
      </Card>
    </AuthShell>
  );
}
