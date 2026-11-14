"use client";

import { Fingerprint, KeyRound, Mail, MessageSquare, Pencil, Star, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { PasswordField } from "@/components/password-field";
import { CodeFactorSetup, CodeInput, TotpSetup } from "@/components/totp-setup";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, type MfaMethod } from "@/lib/api";
import {
  METHOD_LABELS,
  mfaApi,
  registerPasskey,
  usePasskeySupport,
  type MfaFactor,
  type MfaStatus,
} from "@/lib/mfa";
import { useSessionStore } from "@/stores/session";

const ICONS: Record<MfaMethod, typeof KeyRound> = {
  totp: KeyRound,
  email: Mail,
  sms: MessageSquare,
  passkey: Fingerprint,
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

type Dialogs =
  | { kind: "add"; method: MfaMethod }
  | { kind: "remove"; factor: MfaFactor }
  | { kind: "rename"; factor: MfaFactor }
  | null;

export function TwoFactorSettings({ onNotice }: { onNotice: (message: string) => void }) {
  const phone = useSessionStore((state) => state.principal?.phoneNumber);
  const passkeysSupported = usePasskeySupport();
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setStatus(await mfaApi.status());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load two-factor settings.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function added(factor: MfaFactor) {
    setDialog(null);
    onNotice(`${METHOD_LABELS[factor.kind]} added.`);
    await load();
  }

  async function makeDefault(factor: MfaFactor) {
    setError("");
    try {
      await mfaApi.update(factor.id, { is_default: true });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update the default.");
    }
  }

  const factors = status?.factors ?? [];
  const has = (method: MfaMethod) => factors.some((factor) => factor.kind === method);
  const available = (["totp", "passkey", "email", "sms"] as MfaMethod[]).filter(
    (method) => method === "passkey" || !has(method),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Two-factor authentication
          <Badge variant={status?.enabled ? "default" : "secondary"}>
            {status?.enabled ? "On" : "Off"}
          </Badge>
        </CardTitle>
        <CardDescription>
          {status?.enabled
            ? "You'll confirm sign-ins with your default method. Any other method below works as a backup."
            : "Add a second step at sign-in. Optional, but strongly recommended."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {factors.length ? (
          <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
            {factors.map((factor) => {
              const Icon = ICONS[factor.kind];
              return (
                <li key={factor.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="bg-secondary grid size-8 shrink-0 place-items-center rounded-md">
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{factor.label}</span>
                      {factor.is_default ? <Badge variant="outline">Default</Badge> : null}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {METHOD_LABELS[factor.kind]} · added {formatDate(factor.created_at)}
                      {factor.last_used_at ? ` · last used ${formatDate(factor.last_used_at)}` : ""}
                    </p>
                  </div>
                  {!factor.is_default ? (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Make default"
                      title="Make default"
                      onClick={() => void makeDefault(factor)}
                    >
                      <Star size={14} />
                    </Button>
                  ) : null}
                  {factor.kind === "passkey" ? (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Rename passkey"
                      title="Rename"
                      onClick={() => setDialog({ kind: "rename", factor })}
                    >
                      <Pencil size={14} />
                    </Button>
                  ) : null}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Remove method"
                    title="Remove"
                    onClick={() => setDialog({ kind: "remove", factor })}
                  >
                    <Trash2 size={14} />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex flex-wrap gap-2">
          {available.map((method) => {
            const Icon = ICONS[method];
            return (
              <Button
                key={method}
                variant="outline"
                size="sm"
                disabled={method === "passkey" && !passkeysSupported}
                onClick={() => setDialog({ kind: "add", method })}
              >
                <Icon size={14} /> Add {METHOD_LABELS[method].toLowerCase()}
              </Button>
            );
          })}
        </div>
      </CardContent>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          {dialog?.kind === "add" ? (
            <AddFactor method={dialog.method} phone={phone} onDone={added} />
          ) : null}
          {dialog?.kind === "remove" ? (
            <RemoveFactor
              factor={dialog.factor}
              requireTotp={dialog.factor.kind !== "totp" && has("totp")}
              onDone={async () => {
                setDialog(null);
                onNotice(`${METHOD_LABELS[dialog.factor.kind]} removed.`);
                await load();
              }}
            />
          ) : null}
          {dialog?.kind === "rename" ? (
            <RenamePasskey
              factor={dialog.factor}
              onDone={async () => {
                setDialog(null);
                await load();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function AddFactor({
  method,
  phone,
  onDone,
}: {
  method: MfaMethod;
  phone: string | null | undefined;
  onDone: (factor: MfaFactor) => void;
}) {
  const [name, setName] = useState("This device");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function addPasskey() {
    setBusy(true);
    setError("");
    try {
      onDone(await registerPasskey(name.trim() || "Passkey"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Passkey setup was cancelled.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add {METHOD_LABELS[method].toLowerCase()}</DialogTitle>
        <DialogDescription>
          {method === "totp" && "Scan the QR code with your authenticator app."}
          {method === "passkey" && "Use Face ID, Touch ID, Windows Hello or a security key."}
          {method === "email" && "We'll confirm your inbox with a one-time code."}
          {method === "sms" && "We'll confirm your number with a one-time code."}
        </DialogDescription>
      </DialogHeader>
      {method === "totp" ? <TotpSetup onDone={onDone} /> : null}
      {method === "email" || method === "sms" ? (
        <CodeFactorSetup method={method} defaultPhone={phone} onDone={onDone} />
      ) : null}
      {method === "passkey" ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="passkey-name">Name</Label>
            <Input id="passkey-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button className="w-full" onClick={() => void addPasskey()} disabled={busy}>
            <Fingerprint size={15} /> {busy ? "Waiting for device…" : "Create passkey"}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function RemoveFactor({
  factor,
  requireTotp,
  onDone,
}: {
  factor: MfaFactor;
  requireTotp: boolean;
  onDone: () => void;
}) {
  const [mode, setMode] = useState<"password" | "code">(requireTotp ? "code" : "password");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = mode === "password" ? password.length > 0 : code.length === 6;

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await mfaApi.remove(factor.id, mode === "password" ? { password } : { code });
      onDone();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not remove this method.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Remove {factor.label}?</DialogTitle>
        <DialogDescription>
          Confirm it&apos;s you with your{" "}
          {mode === "password" ? "account password" : "authenticator app"}.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        {mode === "password" ? (
          <PasswordField
            id="remove-password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        ) : (
          <CodeInput id="remove-code" value={code} onChange={setCode} autoFocus />
        )}
        <button
          type="button"
          className="text-brand text-xs font-semibold hover:underline"
          onClick={() => setMode(mode === "password" ? "code" : "password")}
        >
          {mode === "password" ? "Use an authenticator code instead" : "Use my password instead"}
        </button>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button
          variant="destructive"
          className="w-full"
          disabled={!ready || busy}
          onClick={() => void remove()}
        >
          {busy ? "Removing…" : "Remove method"}
        </Button>
      </div>
    </>
  );
}

function RenamePasskey({ factor, onDone }: { factor: MfaFactor; onDone: () => void }) {
  const [name, setName] = useState(factor.label);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    try {
      await mfaApi.update(factor.id, { name: name.trim() });
      onDone();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not rename the passkey.");
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Rename passkey</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={64} />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button className="w-full" disabled={!name.trim()} onClick={() => void save()}>
          Save
        </Button>
      </div>
    </>
  );
}
