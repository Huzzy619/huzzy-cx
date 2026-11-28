"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { Button } from "@/components/ui/button";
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
  const mismatch = confirmPw.length > 0 && confirmPw !== newPw;
  const sameAsCurrent = newPw.length > 0 && newPw === currentPw;
  const pwValid = currentPw.length > 0 && passwordValid(newPw) && !mismatch && !sameAsCurrent;

  useEffect(() => {
    api<Principal>("/api/v1/auth/me")
      .then((me) => {
        setFullName(me.full_name);
        setPhone(me.phone_number ?? "");
        setEmail(me.email ?? "");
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
            <Input id="full-name" value={fullName} onChange={(event) => setFullName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone number</Label>
            <Input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
          <Button onClick={() => void saveProfile()}>Save profile</Button>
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
      {error ? <p className="text-sm text-critical">{error}</p> : null}
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
