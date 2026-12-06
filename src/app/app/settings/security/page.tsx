"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { DeviceSessions } from "@/components/device-sessions";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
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
  push_opt_out: boolean;
  lock_screen_details: boolean;
  push_devices: number;
  quiet_start: string | null;
  quiet_end: string | null;
};

export default function SecurityPage() {
  const email = useSessionStore((state) => state.principal?.email);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [savedPrefs, setSavedPrefs] = useState<Preferences | null>(null);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [preferencesSaving, setPreferencesSaving] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [toast, setToast] = useState("");
  const mismatch = confirm.length > 0 && confirm !== next;
  const sameAsCurrent = next.length > 0 && next === current;
  const valid = current.length > 0 && passwordValid(next) && !mismatch && !sameAsCurrent;

  async function loadPreferences() {
    setPreferencesLoading(true);
    setPreferencesError("");
    try {
      const loaded = await tenantApi<Preferences>("/notifications/preferences");
      setPrefs(loaded);
      setSavedPrefs(loaded);
    } catch (caught) {
      setPreferencesError(
        caught instanceof ApiError ? caught.message : "Could not load notification preferences.",
      );
    } finally {
      setPreferencesLoading(false);
    }
  }

  useEffect(() => {
    void loadPreferences();
  }, []);

  async function savePassword() {
    setPasswordError("");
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
      setPasswordError(
        caught instanceof ApiError ? caught.message : "Could not update the password.",
      );
    }
  }

  async function savePreferences(nextPrefs: Preferences) {
    setPrefs(nextPrefs);
    setPreferencesError("");
    setPreferencesSaving(true);
    try {
      const saved = await tenantApi<Preferences>("/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify(nextPrefs),
      });
      setPrefs(saved);
      setSavedPrefs(saved);
      setToast("Notification preferences saved.");
    } catch (caught) {
      if (savedPrefs) setPrefs(savedPrefs);
      setPreferencesError(
        caught instanceof ApiError ? caught.message : "Could not save notification preferences.",
      );
    } finally {
      setPreferencesSaving(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Security"
        eyebrow="Settings"
        description="Password, two-factor sign-in and notification delivery for your account."
      />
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
            {passwordError ? (
              <p role="alert" className="text-sm text-critical">
                {passwordError}
              </p>
            ) : null}
            <Button variant="brand" disabled={!valid} onClick={() => void savePassword()}>
              Update password
            </Button>
          </CardContent>
        </Card>
        <DeviceSessions onNotice={setToast} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Delivery</CardTitle>
            <CardDescription>Quiet hours use 24-hour HH:MM.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {preferencesLoading ? (
              <p role="status" className="text-muted-foreground text-sm">
                Loading notification preferences…
              </p>
            ) : null}
            {preferencesError ? (
              <div role="alert" className="space-y-2 text-sm text-critical">
                <p>{preferencesError}</p>
                {!prefs ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={preferencesLoading}
                    onClick={() => void loadPreferences()}
                  >
                    Try again
                  </Button>
                ) : null}
              </div>
            ) : null}
            {prefs && !preferencesLoading ? (
              <>
                <label className="flex items-center justify-between gap-3 text-sm">
                  Email opt-out
                  <Switch
                    checked={prefs.email_opt_out}
                    disabled={preferencesSaving}
                    onCheckedChange={(checked) =>
                      void savePreferences({ ...prefs, email_opt_out: checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm">
                  SMS opt-out
                  <Switch
                    checked={prefs.sms_opt_out}
                    disabled={preferencesSaving}
                    onCheckedChange={(checked) =>
                      void savePreferences({ ...prefs, sms_opt_out: checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    Mobile push opt-out
                    {prefs.push_devices === 0 ? (
                      <span
                        className="block text-xs text-muted-foreground"
                        data-cy="push-no-devices"
                      >
                        No mobile devices registered
                      </span>
                    ) : null}
                  </span>
                  <Switch
                    checked={prefs.push_opt_out}
                    disabled={preferencesSaving}
                    onCheckedChange={(checked) =>
                      void savePreferences({ ...prefs, push_opt_out: checked })
                    }
                    data-cy="pref-push-opt-out"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    Show details on lock screen
                    <span className="block text-xs text-muted-foreground">
                      Off: phone notifications say only what kind they are.
                    </span>
                  </span>
                  <Switch
                    checked={prefs.lock_screen_details}
                    disabled={preferencesSaving}
                    onCheckedChange={(checked) =>
                      void savePreferences({ ...prefs, lock_screen_details: checked })
                    }
                    data-cy="pref-lock-screen-details"
                  />
                </label>
                <div className="space-y-1.5">
                  <Label htmlFor="quiet-start">Quiet start</Label>
                  <Input
                    id="quiet-start"
                    value={prefs.quiet_start ?? ""}
                    disabled={preferencesSaving}
                    placeholder="21:00"
                    onChange={(event) =>
                      setPrefs({ ...prefs, quiet_start: event.target.value || null })
                    }
                    onBlur={() => void savePreferences(prefs)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="quiet-end">Quiet end</Label>
                  <Input
                    id="quiet-end"
                    value={prefs.quiet_end ?? ""}
                    disabled={preferencesSaving}
                    placeholder="07:00"
                    onChange={(event) =>
                      setPrefs({ ...prefs, quiet_end: event.target.value || null })
                    }
                    onBlur={() => void savePreferences(prefs)}
                  />
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
