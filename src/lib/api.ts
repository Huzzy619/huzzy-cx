export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  mfa_required: boolean;
  enrollment_required: boolean;
  otpauth_uri: string | null;
  temp_token: string | null;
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
};

export type OrganisationRecord = {
  id: string;
  name: string;
  slug: string;
  status: string;
  country_code: string;
  default_timezone: string;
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
let refreshInFlight: Promise<TokenResponse | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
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
    refreshInFlight = fetch("/api/v1/auth/refresh", {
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

  const response = await fetch(path, {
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
