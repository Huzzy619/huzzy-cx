"use client";

import { Check, Copy, RefreshCw } from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api";
import { mfaApi, type MfaFactor, type TotpSetup as TotpSetupData } from "@/lib/mfa";

export function CodeInput({
  id,
  value,
  onChange,
  autoFocus,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="000000"
      autoFocus={autoFocus}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
      className="h-11 rounded-lg text-center text-lg tracking-[0.35em]"
    />
  );
}

export function TotpSetup({ onDone }: { onDone: (factor: MfaFactor) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [setup, setSetup] = useState<TotpSetupData | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);

  const start = useCallback(async () => {
    setLoading(true);
    setError("");
    setCode("");
    try {
      setSetup(await mfaApi.totpSetup());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not start setup.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void start();
  }, [start]);

  useEffect(() => {
    if (!setup || !canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, setup.otpauth_uri, {
      width: 184,
      margin: 1,
      errorCorrectionLevel: "M",
    }).catch(() => setError("Could not draw the QR code. Use the setup key instead."));
  }, [setup]);

  async function copySecret() {
    if (!setup) return;
    await navigator.clipboard.writeText(setup.secret);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    setConfirming(true);
    setError("");
    try {
      onDone(await mfaApi.totpConfirm(code));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That code didn't match.");
      setCode("");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div>
      <ol className="text-muted-foreground mb-4 list-decimal space-y-1 pl-4 text-xs leading-relaxed">
        <li>Open Google Authenticator, 1Password, Authy or a similar app.</li>
        <li>Scan the QR code, or enter the setup key manually.</li>
        <li>Type the 6-digit code the app shows.</li>
      </ol>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="grid size-[200px] shrink-0 place-items-center rounded-xl border border-border/70 bg-white p-2">
          {setup ? (
            <canvas ref={canvasRef} aria-label="Authenticator QR code" />
          ) : (
            <span className="text-muted-foreground text-xs">
              {loading ? "Generating…" : "No code yet"}
            </span>
          )}
        </div>
        <div className="w-full min-w-0">
          <p className="text-muted-foreground text-[11px] font-semibold tracking-wide">
            SETUP KEY
          </p>
          <div className="bg-secondary/60 mt-1 flex items-center gap-2 rounded-lg border border-border/70 px-3 py-2">
            <code className="flex-1 font-mono text-sm break-all">
              {setup?.secret_grouped ?? "••••"}
            </code>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7"
              disabled={!setup}
              onClick={copySecret}
              aria-label="Copy setup key"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </Button>
          </div>
          {setup ? (
            <p className="text-muted-foreground mt-2 text-[11px] leading-relaxed">
              Account: {setup.account_name} · Time-based · {setup.digits} digits ·{" "}
              {setup.period}s
            </p>
          ) : null}
          <button
            type="button"
            onClick={start}
            disabled={loading}
            className="text-brand mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
          >
            <RefreshCw size={12} /> Generate a new key
          </button>
        </div>
      </div>

      <form onSubmit={confirm} className="mt-5">
        <Label htmlFor="totp-confirm" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
          6-digit code from your app
        </Label>
        <CodeInput id="totp-confirm" value={code} onChange={setCode} />
        {error ? <p className="text-destructive mt-2 text-xs">{error}</p> : null}
        <Button
          className="mt-4 h-11 w-full"
          size="lg"
          type="submit"
          disabled={!setup || code.length !== 6 || confirming}
        >
          {confirming ? "Verifying…" : "Turn on authenticator"}
        </Button>
      </form>
    </div>
  );
}

export function CodeFactorSetup({
  method,
  defaultPhone,
  onDone,
}: {
  method: "email" | "sms";
  defaultPhone?: string | null;
  onDone: (factor: MfaFactor) => void;
}) {
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [destination, setDestination] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setError("");
    try {
      const result = await mfaApi.codeEnable(method, method === "sms" ? phone : undefined);
      setDestination(result.destination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send the code.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onDone(await mfaApi.codeConfirm(method, code));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "That code didn't match.");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {method === "sms" && !destination ? (
        <>
          <Label htmlFor="mfa-phone" className="text-muted-foreground mb-1.5 text-[11.5px] font-bold">
            Mobile number
          </Label>
          <Input
            id="mfa-phone"
            type="tel"
            placeholder="+234 801 234 5678"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mb-4 h-11 rounded-lg"
          />
        </>
      ) : null}

      {destination ? (
        <form onSubmit={confirm}>
          <p className="text-muted-foreground mb-3 text-xs">
            We sent a 6-digit code to <strong className="text-foreground">{destination}</strong>.
          </p>
          <CodeInput id={`${method}-confirm`} value={code} onChange={setCode} autoFocus />
          {error ? <p className="text-destructive mt-2 text-xs">{error}</p> : null}
          <Button
            className="mt-4 h-11 w-full"
            size="lg"
            type="submit"
            disabled={code.length !== 6 || busy}
          >
            {busy ? "Verifying…" : "Confirm"}
          </Button>
          <button
            type="button"
            onClick={send}
            disabled={busy}
            className="text-brand mt-3 w-full text-center text-xs font-semibold hover:underline"
          >
            Resend code
          </button>
        </form>
      ) : (
        <>
          {error ? <p className="text-destructive mb-3 text-xs">{error}</p> : null}
          <Button
            className="h-11 w-full"
            size="lg"
            onClick={send}
            disabled={busy || (method === "sms" && phone.trim().length < 7)}
          >
            {busy ? "Sending…" : method === "email" ? "Email me a code" : "Text me a code"}
          </Button>
        </>
      )}
    </div>
  );
}
