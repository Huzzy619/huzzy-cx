"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError, api, type TokenResponse } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

export default function LoginPage() {
  const router = useRouter();
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push(await completeAuthentication(tokens));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Sign-in failed.");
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
          WELCOME BACK
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Good to see you.
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          Sign in to your Kora CX workspace to continue.
        </p>

        <form onSubmit={submit} data-cy="login-form">
          <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
            Work email
          </Label>
          <Input
            id="email"
            data-cy="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-11 rounded-lg text-sm"
            required
          />

          <Label
            htmlFor="password"
            className="text-muted-foreground mt-4 mb-1.5 text-[11.5px] font-bold"
          >
            Password
          </Label>
          <PasswordInput
            id="password"
            data-cy="login-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            className="h-11 rounded-lg text-sm"
            required
          />

          <Link
            href="/forgot-password"
            className="text-brand mt-2.5 mb-5 ml-auto block w-fit text-xs hover:underline"
          >
            Forgot password?
          </Link>

          {error ? (
            <p role="alert" className="text-destructive mb-3 text-xs">
              {error}
            </p>
          ) : null}

          <Button
            data-cy="login-submit"
            className="h-11 w-full"
            size="lg"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Continue to workspace"} <ArrowRight size={16} />
          </Button>
        </form>

        <p className="text-muted-foreground mt-4 text-center text-xs">
          New to Kora CX?{" "}
          <Link href="/register" className="text-brand font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
