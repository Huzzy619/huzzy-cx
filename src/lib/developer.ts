import { tenantApi, tenantPage } from "@/lib/api";

export type ApiKeyEnvironment = "live" | "test";

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  environment: ApiKeyEnvironment;
  scopes: string[];
  is_active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface CreatedApiKey extends ApiKey {
  /** Returned once on creation; the API never returns it again. */
  secret: string;
}

export interface ApiScope {
  name: string;
  group: string;
  description: string;
}

export interface WebhookEventType {
  name: string;
  group: string;
  description: string;
}

export type WebhookStatus = "healthy" | "degraded" | "disabled";

export interface WebhookHealth {
  status: WebhookStatus;
  configured: boolean;
  endpoint_id: string;
  last_event_type: string;
  last_failure_at: string | null;
  last_disabled_at: string | null;
  last_message: string;
}

export interface PortalSession {
  url: string;
  expires_in_seconds: number;
}

export const listApiKeys = () => tenantPage<ApiKey>("/developers/api-keys?page_size=100");

export const listApiScopes = async () => {
  const scopes = await tenantApi<ApiScope[] | { items?: ApiScope[] }>("/developers/api-scopes");
  return Array.isArray(scopes) ? scopes : (scopes?.items ?? []);
};

export const createApiKey = (body: {
  name: string;
  scopes: string[];
  environment: ApiKeyEnvironment;
}) =>
  tenantApi<CreatedApiKey>("/developers/api-keys", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const revokeApiKey = (id: string) =>
  tenantApi<ApiKey>(`/developers/api-keys/${id}`, { method: "DELETE" });

export const listWebhookEvents = async () =>
  (await tenantApi<{ events?: WebhookEventType[] }>("/developers/webhook-events"))?.events ?? [];

/** True when the API says this workspace's plan doesn't include the Developer API. */
export const isPlanGated = (message: string) => /not included in the current plan/i.test(message);

export const getWebhookHealth = () => tenantApi<WebhookHealth>("/developers/webhook-health");

export const createPortalSession = () =>
  tenantApi<PortalSession>("/developers/svix/portal-session", { method: "POST" });

export function relativeTime(iso: string | null): string {
  if (!iso) return "Never";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
