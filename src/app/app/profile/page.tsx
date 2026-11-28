"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
import { useDeskPrefs, type Density } from "@/stores/desk-prefs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, api, setAccessToken, type Principal, type TokenResponse } from "@/lib/api";
import { passwordValid } from "@/lib/password";

export default function ProfilePage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  // Inputs stay disabled until the profile has loaded, so a late load never overwrites typing.
  const [profileLoaded, setProfileLoaded] = useState(false);
  const mismatch = confirmPw.length > 0 && confirmPw !== newPw;
  const sameAsCurrent = newPw.length > 0 && newPw === currentPw;
  const pwValid = currentPw.length > 0 && passwordValid(newPw) && !mismatch && !sameAsCurrent;

  useEffect(() => {
    api<Principal>("/api/v1/auth/me")
      .then((me) => {
        setFullName(me.full_name);
        setPhone(me.phone_number ?? "");
        setEmail(me.email ?? "");
        setProfileLoaded(true);
      })
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load your profile.");
      });
  }, []);

  async function saveProfile() {
    setError("");
    try {
      const me = await api<Principal>("/api/v1/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName, phone_number: phone }),
      });
      setFullName(me.full_name);
      setPhone(me.phone_number ?? "");
      setToast("Profile saved.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save your profile.");
    }
  }

  async function savePassword() {
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/password", {
        method: "POST",
        body: JSON.stringify({ current_password: currentPw, new_password: newPw }),
      });
      if (tokens.access_token) setAccessToken(tokens.access_token);
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setToast("Password updated. Other sessions were signed out.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update the password.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="My profile" description="Your name, phone number and password." />
      <Card>
        <CardHeader>
          <CardTitle>Personal details</CardTitle>
          <CardDescription>{email || "Loading your account."}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="full-name">Full name</Label>
            <Input id="full-name" disabled={!profileLoaded} value={fullName} onChange={(event) => setFullName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone number</Label>
            <Input id="phone" disabled={!profileLoaded} value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
          <Button disabled={!profileLoaded} onClick={() => void saveProfile()}>
            Save profile
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <PasswordField id="current-pw" value={currentPw} onChange={setCurrentPw} autoComplete="current-password" />
          <PasswordField id="new-pw" value={newPw} onChange={setNewPw} showStrength />
          <PasswordField id="confirm-pw" value={confirmPw} onChange={setConfirmPw} />
          <Button disabled={!pwValid} onClick={() => void savePassword()}>
            Update password
          </Button>
        </CardContent>
      </Card>
      <DensityCard onSaved={setToast} onError={setError} />
      {error ? <p className="text-sm text-critical">{error}</p> : null}
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}

/** Desk density (S21 · TOK-40). Zones never move between modes; only spacing and text size change. */
function DensityCard({ onSaved, onError }: { onSaved: (message: string) => void; onError: (message: string) => void }) {
  const { density, loaded, error, load, save } = useDeskPrefs();
  useEffect(() => {
    void load();
  }, [load]);
  const options: { value: Density | null; label: string; hint: string }[] = [
    { value: null, label: "Channel default", hint: "Compact for WhatsApp, Comfortable for calls." },
    { value: "comfortable", label: "Comfortable", hint: "14px text and roomier spacing." },
    { value: "compact", label: "Compact", hint: "13px text and tighter spacing. Buttons stay full size." },
  ];
  async function choose(value: Density | null) {
    try {
      await save(value);
      onSaved("Display density saved.");
    } catch (caught) {
      onError(caught instanceof ApiError ? caught.message : "Could not save the display density.");
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Desk density</CardTitle>
        <CardDescription>How much fits on the escalation desk.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2" role="radiogroup" aria-label="Desk density">
        {error ? <p className="text-degraded text-sm">{error}</p> : null}
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={loaded && density === option.value}
            data-cy={`density-${option.value ?? "default"}`}
            disabled={!loaded}
            onClick={() => void choose(option.value)}
            className="hover:bg-muted aria-checked:border-foreground flex min-h-10 w-full flex-col items-start rounded-lg border px-3 py-2 text-left"
          >
            <span className="text-sm font-medium">{option.label}</span>
            <span className="text-muted-foreground text-xs">{option.hint}</span>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
