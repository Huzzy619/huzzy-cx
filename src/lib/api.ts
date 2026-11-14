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

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let accessToken: string | null = null;
let organisationId: string | null = null;
let refreshInFlight: Promise<TokenResponse | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (!token) organisationId = null;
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
  return fallback;
}

export async function refreshSession(): Promise<TokenResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(apiUrl("/api/v1/auth/refresh"), {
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
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const response = await fetch(apiUrl(path), {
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
    throw new ApiError(response.status, errorMessage(body, "Request failed."));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function tenantApi<T>(path: string, init: RequestInit = {}) {
  return api<T>(tenantPath(path), init);
}

export async function tenantPage<T>(path: string, init: RequestInit = {}) {
  const page = await tenantApi<Page<T>>(path, init);
  return page.items ?? [];
}
