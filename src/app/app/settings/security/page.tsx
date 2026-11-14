"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { SettingsNav } from "@/components/settings-nav";
import { TwoFactorSettings } from "@/components/two-factor-settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ApiError, api, setAccessToken, tenantApi, type TokenResponse } from "@/lib/api";
import { passwordValid } from "@/lib/password";
import { useSessionStore } from "@/stores/session";

type Preferences = {
  sms_opt_out: boolean;
  email_opt_out: boolean;
  quiet_start: string | null;
  quiet_end: string | null;
};

export default function SecurityPage() {
  const email = useSessionStore((state) => state.principal?.email);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const mismatch = confirm.length > 0 && confirm !== next;
  const sameAsCurrent = next.length > 0 && next === current;
  const valid = current.length > 0 && passwordValid(next) && !mismatch && !sameAsCurrent;

  useEffect(() => {
    tenantApi<Preferences>("/notifications/preferences")
      .then(setPrefs)
      .catch(() => setPrefs(null));
  }, []);

  async function savePassword() {
    setError("");
    try {
      const tokens = await api<TokenResponse>("/api/v1/auth/password", {
        method: "POST",
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      if (tokens.access_token) setAccessToken(tokens.access_token);
      setCurrent("");
      setNext("");
      setConfirm("");
      setToast("Password updated. Other sessions were signed out.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update the password.");
    }
  }

  async function savePreferences(nextPrefs: Preferences) {
    setPrefs(nextPrefs);
    try {
      const saved = await tenantApi<Preferences>("/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify(nextPrefs),
      });
      setPrefs(saved);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save notification preferences.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Security"
        description="Password, two-factor sign-in and notification delivery for your account."
      />
      <SettingsNav />
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
        <TwoFactorSettings onNotice={setToast} />
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>{email ? `Signed in as ${email}` : "Signed in"}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="current">Current password</Label>
              <PasswordField id="current" value={current} onChange={setCurrent} autoComplete="current-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new">New password</Label>
              <PasswordField id="new" value={next} onChange={setNext} showStrength />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm new password</Label>
              <PasswordField id="confirm" value={confirm} onChange={setConfirm} />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button disabled={!valid} onClick={() => void savePassword()}>
              Update password
            </Button>
          </CardContent>
        </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Delivery</CardTitle>
            <CardDescription>Quiet hours use 24-hour HH:MM.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              Email opt-out
              <Switch
                checked={Boolean(prefs?.email_opt_out)}
                onCheckedChange={(checked) =>
                  prefs && void savePreferences({ ...prefs, email_opt_out: checked })
                }
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              SMS opt-out
              <Switch
                checked={Boolean(prefs?.sms_opt_out)}
                onCheckedChange={(checked) =>
                  prefs && void savePreferences({ ...prefs, sms_opt_out: checked })
                }
              />
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="quiet-start">Quiet start</Label>
              <Input
                id="quiet-start"
                value={prefs?.quiet_start ?? ""}
                placeholder="21:00"
                onChange={(event) =>
                  prefs && setPrefs({ ...prefs, quiet_start: event.target.value || null })
                }
                onBlur={() => prefs && void savePreferences(prefs)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiet-end">Quiet end</Label>
              <Input
                id="quiet-end"
                value={prefs?.quiet_end ?? ""}
                placeholder="07:00"
                onChange={(event) =>
                  prefs && setPrefs({ ...prefs, quiet_end: event.target.value || null })
                }
                onBlur={() => prefs && void savePreferences(prefs)}
              />
            </div>
          </CardContent>
        </Card>
      </div>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
