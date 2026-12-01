export type MfaMethod = "totp" | "email" | "sms" | "passkey";

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  mfa_required: boolean;
  temp_token: string | null;
  methods: MfaMethod[];
  default_method: MfaMethod | null;
  masked_email: string | null;
  masked_phone: string | null;
  mfa_setup_prompt: boolean;
  email_verified: boolean;
};

export type Principal = {
  user_id: string | null;
  organisation_id: string;
  membership_id: string | null;
  role: string | null;
  permissions: string[];
  is_service: boolean;
  email: string | null;
  full_name: string;
  phone_number?: string | null;
  mfa_enabled?: boolean;
  mfa_setup_prompt?: boolean;
  email_verified?: boolean;
};

export type Page<T> = {
  items: T[];
  count: number;
  page: number;
  page_size: number;
};

export type OrganisationRecord = {
  id: string;
  name: string;
  slug: string;
  status: string;
  country_code: string;
  default_timezone: string;
  billing_email?: string;
};

export type OrganisationChoice = {
  organisation_id: string;
  organisation_name: string;
  organisation_slug: string;
  membership_id: string;
  role: string;
  status: string;
};

export type MembershipRecord = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  status: string;
  joined_at: string | null;
  invitation_token?: string | null;
};

export type InvitationPreview = {
  organisation_name: string;
  organisation_slug: string;
  email: string;
  full_name: string;
  role: string;
};

export class ApiError extends Error {
  status: number;
  /** The parsed error body, for routes that explain themselves (e.g. a 409 publish gate). */
  body: unknown;

  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function fetchApi(input: RequestInfo | URL, init?: RequestInit) {
  try {
    return await fetch(input, init);
  } catch (caught) {
    if (caught instanceof TypeError) {
      throw new ApiError(
        0,
        "Unable to reach the Kora CX service. Check your connection or try again later.",
      );
    }
    throw caught;
  }
}

let accessToken: string | null = null;
let organisationId: string | null = null;
let refreshInFlight: Promise<TokenResponse | null> | null = null;

const accessTokenListeners = new Set<(token: string | null) => void>();

export function setAccessToken(token: string | null) {
  const changed = token !== accessToken;
  accessToken = token;
  if (!token) organisationId = null;
  if (changed) accessTokenListeners.forEach((listener) => listener(token));
}

/** Notified whenever the access token changes (login, refresh, logout). Returns the unsubscribe function. */
export function onAccessTokenChange(listener: (token: string | null) => void): () => void {
  accessTokenListeners.add(listener);
  return () => accessTokenListeners.delete(listener);
}

export function getAccessToken() {
  return accessToken;
}

export function setOrganisationId(id: string | null) {
  organisationId = id;
}

export function getOrganisationId() {
  return organisationId;
}

/**
 * The browser calls the API directly (no Next.js proxy), so the Network tab
 * shows the real backend URL. Set NEXT_PUBLIC_API_BASE_URL to override; by
 * default it is the current hostname on port 8000, which keeps the API
 * same-site with the console so the refresh cookie is sent.
 */
export function apiBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }
  return "http://localhost:8000";
}

export function apiUrl(path: string) {
  return /^https?:\/\//.test(path) ? path : `${apiBaseUrl()}${path}`;
}

export function tenantPath(path: string) {
  if (!organisationId) {
    throw new ApiError(401, "Select an organisation before calling this route.");
  }
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `/api/v1/${organisationId}${suffix}`;
}

function errorMessage(body: unknown, fallback: string) {
  if (!body || typeof body !== "object") return fallback;
  const record = body as Record<string, unknown>;
  if (typeof record.message === "string" && record.message) return record.message;
  if (typeof record.detail === "string" && record.detail) return record.detail;
  // FastAPI/Ninja validation errors arrive as `detail: [{ loc, msg }]`.
  if (Array.isArray(record.detail)) {
    const messages = record.detail
      .map((item) => {
        if (!item || typeof item !== "object") return "";
        const { msg, loc } = item as { msg?: unknown; loc?: unknown };
        if (typeof msg !== "string") return "";
        const field = Array.isArray(loc) ? String(loc[loc.length - 1] ?? "") : "";
        const clean = msg.replace(/^value is not a valid email address:\s*/i, "").replace(/^Value error,\s*/i, "");
        return field && !["body", "payload"].includes(field) ? `${humanizeField(field)}: ${clean}` : clean;
      })
      .filter(Boolean);
    if (messages.length) return messages.join(" ");
  }
  return fallback;
}

function humanizeField(field: string) {
  const text = field.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** True when the API refused because the workspace plan lacks a feature or seats. */
export function isPlanGateError(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  return /not included in the current plan|no available seats|upgrade the plan/i.test(error.message);
}

export async function refreshSession(): Promise<TokenResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetchApi(apiUrl("/api/v1/auth/refresh"), {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = (await response.json()) as TokenResponse;
        if (data.access_token) setAccessToken(data.access_token);
        return data;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  // Let the browser set multipart boundary for FormData; default JSON otherwise.
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetchApi(apiUrl(path), {
    ...init,
    headers,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    retry &&
    accessToken &&
    !path.endsWith("/auth/refresh") &&
    !path.endsWith("/auth/login")
  ) {
    const refreshed = await refreshSession();
    if (refreshed?.access_token) return api<T>(path, init, false);
  }

  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    throw new ApiError(response.status, errorMessage(body, "Request failed."), body);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function tenantApi<T>(path: string, init: RequestInit = {}) {
  return api<T>(tenantPath(path), init);
}

const ALL_PAGES_SIZE = 100;
/** Safety cap when following pages: 20 × 100 rows. Lists that can exceed it need server paging (useServerList). */
const ALL_PAGES_MAX = 20;

/**
 * Every row of a list. The API pages everything (default 20 per page), so a bare GET silently returned only
 * the first 20 rows. Without an explicit `page_size` this follows pages until the server's `count` is
 * reached. With an explicit `page_size` it returns exactly that one page (the caller asked for a slice).
 */
export async function tenantPage<T>(path: string, init: RequestInit = {}) {
  if (/[?&]page_size=/.test(path)) {
    const page = await tenantApi<Page<T>>(path, init);
    return page.items ?? [];
  }
  const separator = path.includes("?") ? "&" : "?";
  const rows: T[] = [];
  for (let pageNumber = 1; pageNumber <= ALL_PAGES_MAX; pageNumber += 1) {
    const page = await tenantApi<Page<T>>(`${path}${separator}page=${pageNumber}&page_size=${ALL_PAGES_SIZE}`, init);
    const items = page.items ?? [];
    rows.push(...items);
    const total = typeof page.count === "number" ? page.count : rows.length;
    if (!items.length || rows.length >= total) break;
  }
  return rows;
}

/** One page plus the server's total, so callers can say when they show only part of the data (CMP-23). */
export async function tenantPageWithTotal<T>(path: string, init: RequestInit = {}) {
  const page = await tenantApi<Page<T>>(path, init);
  const items = page.items ?? [];
  return { items, total: typeof page.count === "number" ? page.count : items.length };
}
