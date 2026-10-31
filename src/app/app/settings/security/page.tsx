"use client";

import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { PasswordField } from "@/components/password-field";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { passwordValid } from "@/lib/password";

export default function SecurityPage() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [toast, setToast] = useState("");
  const mismatch = confirm.length > 0 && confirm !== next;
  const sameAsCurrent = next.length > 0 && next === current;
  const valid = current.length > 0 && passwordValid(next) && !mismatch && !sameAsCurrent;

  function save() {
    setCurrent("");
    setNext("");
    setConfirm("");
    setToast("Password updated in this preview. Other sessions would be signed out.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Security"
        description="Password, sessions and authentication policy for your account."
      />
      <SettingsNav />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>You&apos;re signed in as Amaka Nwosu (Admin)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="current">Current password</Label>
              <PasswordField
                id="current"
                value={current}
                onChange={setCurrent}
                placeholder="Enter your current password"
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new">New password</Label>
              <PasswordField id="new" value={next} onChange={setNext} showStrength />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm new password</Label>
              <PasswordField
                id="confirm"
                value={confirm}
                onChange={setConfirm}
                placeholder="Re-enter your new password"
              />
            </div>
            {mismatch ? (
              <p className="text-sm text-red-600 dark:text-red-400">Passwords don&apos;t match yet.</p>
            ) : null}
            {!mismatch && sameAsCurrent ? (
              <p className="text-sm text-red-600 dark:text-red-400">
                New password must differ from your current one.
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <ShieldCheck size={13} /> Passwords are validated locally in this preview.
              </span>
              <Button disabled={!valid} onClick={save}>
                Update password
              </Button>
            </div>
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <KeyRound size={16} />
              </span>
              <CardTitle className="text-base">Password policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {(
                [
                  ["Minimum length", "8 characters"],
                  ["Complexity", "Upper, lower, number, symbol"],
                  ["History", "Last 5 remembered"],
                  ["Expiry", "90 days"],
                ] as const
              ).map(([label, value]) => (
                <div className="flex justify-between gap-3" key={label}>
                  <span className="text-muted-foreground">{label}</span>
                  <span className="max-w-[55%] text-right font-medium">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <Lock size={16} />
              </span>
              <CardTitle className="text-base">Other protections</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Multi-factor auth is enforced for admins. Sessions on other devices are signed out
                after a password change.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
