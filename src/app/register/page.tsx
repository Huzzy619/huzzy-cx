"use client";

import { ArrowRight, Building2, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { CountrySelect } from "@/components/country-select";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api, type TokenResponse } from "@/lib/api";
import { passwordValid } from "@/lib/password";
import { useSessionStore } from "@/stores/session";

export default function RegisterPage() {
  const router = useRouter();
  const completeAuthentication = useSessionStore((state) => state.completeAuthentication);
  const emailInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("NG");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [organisationName, setOrganisationName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  const emailValid = Boolean(email.trim() && emailInput.current?.validity.valid);
  const identityValid = Boolean(
    firstName.trim() &&
      lastName.trim() &&
      emailValid &&
      phone.replace(/\D/g, "").length >= 7 &&
      passwordValid(password),
  );

  async function continueToOrganisation() {
    if (!identityValid || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await api<{ available: boolean; detail?: string }>(
        "/api/v1/auth/register/check-email",
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim() }),
        },
      );
      if (!result.available) {
        setEmailTouched(true);
        setError(result.detail || "An account with this email already exists.");
        return;
      }
      setStep(2);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not verify this email address.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
          full_name: `${firstName.trim()} ${lastName.trim()}`,
          organisation_name: organisationName.trim(),
          phone_number: phone.trim(),
          country_code: country,
        }),
      });
      const next = await completeAuthentication(tokens);
      router.push(
        tokens.email_verified === false && tokens.access_token
          ? `/verify-email?${new URLSearchParams({ email: email.trim(), next })}`
          : next,
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the workspace.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          {step === 1 ? <KeyRound size={20} /> : <Building2 size={20} />}
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          {step === 1 ? "CREATE YOUR ACCOUNT" : "NAME YOUR WORKSPACE"}
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          {step === 1 ? "Start your workspace." : "Where will the team work?"}
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          {step === 1
            ? "Set up the owner account. Privileged roles confirm an authenticator on the next step."
            : "This becomes the organisation your team signs in to."}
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
                  data-cy="register-first-name"
                  placeholder="Amaka"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  className="h-11 rounded-lg"
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
                  Last name
                </Label>
                <Input
                  id="lastName"
                  data-cy="register-last-name"
                  placeholder="Nwosu"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  className="h-11 rounded-lg"
                />
              </div>
            </div>
            <Label htmlFor="email" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Work email
            </Label>
            <Input
              id="email"
              data-cy="register-email"
              ref={emailInput}
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              aria-invalid={emailTouched && !emailValid}
              aria-describedby={emailTouched && !emailValid ? "email-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError("");
              }}
              onBlur={() => setEmailTouched(true)}
              className="mb-4 h-11 rounded-lg"
            />
            {emailTouched && !emailValid ? (
              <p id="email-error" role="alert" className="text-destructive -mt-3 mb-4 text-xs">
                Enter a valid work email address.
              </p>
            ) : null}
            <Label htmlFor="phone" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Phone number
            </Label>
            <div className="mb-4 flex gap-2">
              <CountrySelect value={country} onChange={setCountry} />
              <Input
                id="phone"
                data-cy="register-phone"
                inputMode="tel"
                placeholder="801 234 5678"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-11 flex-1 rounded-lg"
              />
            </div>
            <Label htmlFor="password" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Password
            </Label>
            <PasswordField
              id="password"
              data-cy="register-password"
              value={password}
              onChange={setPassword}
              placeholder="Create a strong password"
              showStrength
            />
            {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
            <Button
              data-cy="register-continue"
              className="mt-5 h-11 w-full"
              size="lg"
              disabled={!identityValid || submitting}
              onClick={() => void continueToOrganisation()}
            >
              {submitting ? "Checking…" : "Continue"} <ArrowRight size={16} />
            </Button>
            <p className="text-muted-foreground mt-4 text-center text-xs">
              Already have an account?{" "}
              <Link href="/login" className="text-brand font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </>
        ) : (
          <form onSubmit={submit} data-cy="register-org-form">
            <Label htmlFor="organisation" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
              Organisation name
            </Label>
            <Input
              id="organisation"
              data-cy="register-organisation"
              placeholder="Northstar Financial"
              value={organisationName}
              onChange={(event) => setOrganisationName(event.target.value)}
              className="mb-4 h-11 rounded-lg"
              required
            />
            {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
            <Button
              data-cy="register-submit"
              className="h-11 w-full"
              size="lg"
              type="submit"
              disabled={!organisationName.trim() || submitting}
            >
              {submitting ? "Creating…" : "Create workspace"} <ArrowRight size={16} />
            </Button>
            <button
              type="button"
              className="text-brand mt-3 w-full text-center text-xs font-semibold hover:underline"
              onClick={() => {
                setError("");
                setStep(1);
              }}
            >
              Change an earlier field
            </button>
          </form>
        )}
      </Card>
    </AuthShell>
  );
}
