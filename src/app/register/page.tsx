"use client";

import { ArrowRight, KeyRound, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { CountrySelect } from "@/components/country-select";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { passwordValid } from "@/lib/password";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("NG");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  const valid =
    step === 1
      ? Boolean(
          firstName.trim() &&
            lastName.trim() &&
            email.includes("@") &&
            phone.replace(/\D/g, "").length >= 7 &&
            passwordValid(password),
        )
      : code.replace(/\D/g, "").length === 6;

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          {step === 1 ? <KeyRound size={20} /> : <MailCheck size={20} />}
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          {step === 1 ? "CREATE YOUR ACCOUNT" : "CONFIRM YOUR EMAIL"}
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {step === 1 ? "Start your workspace." : "Enter your code."}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {step === 1
            ? "Set up your organisation in a few minutes."
            : `We sent a 6-digit code to ${email || "your email"}.`}
        </p>

        {step === 1 ? (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="firstName" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                  First name
                </Label>
                <Input
                  id="firstName"
                  placeholder="Amaka"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-11 rounded-lg"
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                  Last name
                </Label>
                <Input
                  id="lastName"
                  placeholder="Nwosu"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-11 rounded-lg"
                />
              </div>
            </div>
            <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Work email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mb-4 h-11 rounded-lg"
            />
            <Label htmlFor="phone" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Phone number
            </Label>
            <div className="mb-4 flex gap-2">
              <CountrySelect value={country} onChange={setCountry} />
              <Input
                id="phone"
                inputMode="tel"
                placeholder="801 234 5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 flex-1 rounded-lg"
              />
            </div>
            <Label htmlFor="password" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Password
            </Label>
            <PasswordField
              id="password"
              value={password}
              onChange={setPassword}
              placeholder="Create a strong password"
              showStrength
            />
            <Button
              className="mt-5 h-11 w-full"
              size="lg"
              disabled={!valid}
              onClick={() => setStep(2)}
            >
              Send confirmation code <ArrowRight size={16} />
            </Button>
            <p className="text-muted-foreground mt-4 text-center text-xs">
              Already have an account?{" "}
              <Link href="/login" className="text-brand font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </>
        ) : (
          <>
            <Label htmlFor="code" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              6-digit code
            </Label>
            <Input
              id="code"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="mb-4 h-11 rounded-lg text-center text-lg tracking-[0.35em]"
            />
            <Button
              className="h-11 w-full"
              size="lg"
              disabled={!valid}
              onClick={() => router.push("/mfa-verify")}
            >
              Verify &amp; continue <ArrowRight size={16} />
            </Button>
            <button
              type="button"
              className="text-brand mt-3 w-full text-center text-xs font-semibold hover:underline"
              onClick={() => setStep(1)}
            >
              Change an earlier field
            </button>
          </>
        )}
        <p className="text-muted-foreground mt-4 text-center text-xs">
          Prototype flow · no account is created and no email is sent.
        </p>
      </Card>
    </AuthShell>
  );
}
