import { useSyncExternalStore } from "react";

import { api, type MfaMethod } from "@/lib/api";

export type MfaFactor = {
  id: string;
  kind: MfaMethod;
  label: string;
  is_default: boolean;
  created_at: string;
  last_used_at: string | null;
};

export type MfaStatus = {
  enabled: boolean;
  factors: MfaFactor[];
  setup_prompt: boolean;
  snoozed_until: string | null;
  skip_count: number;
  snooze_options: number[];
};

export type TotpSetup = {
  factor_id: string;
  otpauth_uri: string;
  secret: string;
  secret_grouped: string;
  issuer: string;
  account_name: string;
  digits: number;
  period: number;
  algorithm: string;
};

export type CodeFactorStart = {
  factor_id: string;
  method: "email" | "sms";
  destination: string;
};

export const METHOD_LABELS: Record<MfaMethod, string> = {
  totp: "Authenticator app",
  email: "Email code",
  sms: "SMS code",
  passkey: "Passkey",
};

const base = "/api/v1/auth/me/mfa";

function post<T>(path: string, body?: unknown) {
  return api<T>(`${base}${path}`, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const mfaApi = {
  status: () => api<MfaStatus>(base),
  totpSetup: () => post<TotpSetup>("/totp/setup"),
  totpConfirm: (code: string) => post<MfaFactor>("/totp/confirm", { code }),
  codeEnable: (method: "email" | "sms", phoneNumber?: string) =>
    post<CodeFactorStart>(`/${method}/enable`, { phone_number: phoneNumber ?? null }),
  codeConfirm: (method: "email" | "sms", code: string) =>
    post<MfaFactor>(`/${method}/confirm`, { code }),
  passkeyOptions: () => post<Record<string, unknown>>("/passkeys/register/options"),
  passkeyRegister: (credential: unknown, name: string) =>
    post<MfaFactor>("/passkeys/register/verify", { credential, name }),
  snooze: (days: number) =>
    post<{ snoozed_until: string; skip_count: number }>("/snooze", { days }),
  update: (factorId: string, body: { is_default?: boolean; name?: string }) =>
    api<MfaFactor>(`${base}/${factorId}`, { method: "PATCH", body: JSON.stringify(body) }),
  remove: (factorId: string, body: { password?: string; code?: string }) =>
    post<{ status: string }>(`/${factorId}/remove`, body),
};

function passkeysSupported() {
  return typeof window !== "undefined" && typeof window.PublicKeyCredential === "function";
}

const noopSubscribe = () => () => undefined;

export function usePasskeySupport() {
  return useSyncExternalStore(noopSubscribe, passkeysSupported, () => true);
}

export async function registerPasskey(name: string) {
  const { startRegistration } = await import("@simplewebauthn/browser");
  const options = await mfaApi.passkeyOptions();
  const credential = await startRegistration({
    optionsJSON: options as unknown as Parameters<typeof startRegistration>[0]["optionsJSON"],
  });
  return mfaApi.passkeyRegister(credential, name);
}
