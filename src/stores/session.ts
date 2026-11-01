import { create } from "zustand";

import {
  api,
  getAccessToken,
  refreshSession,
  setAccessToken,
  type OrganisationChoice,
  type OrganisationRecord,
  type Principal as PrincipalResponse,
  type TokenResponse,
} from "@/lib/api";
import { landingForRole, personaForRole } from "@/lib/roles";
import type { Persona } from "@/lib/persona";

export type PendingMfa = {
  tempToken: string;
  enrollmentRequired: boolean;
  otpauthUri: string | null;
  destination: "auto" | "workspace";
};

export type SessionPrincipal = {
  userId: string | null;
  email: string;
  fullName: string;
  organisationId: string;
  organisationName: string;
  role: string;
  membershipId: string | null;
  persona: Persona;
};

type SessionState = {
  status: "unknown" | "anonymous" | "ready";
  principal: SessionPrincipal | null;
  organisations: OrganisationChoice[];
  pendingMfa: PendingMfa | null;
  restore: () => Promise<void>;
  establish: (accessToken: string) => Promise<SessionPrincipal>;
  completeAuthentication: (
    tokens: TokenResponse,
    destination?: "auto" | "workspace",
  ) => Promise<string>;
  setPendingMfa: (pending: PendingMfa | null) => void;
  logout: () => Promise<void>;
};

function toPrincipal(
  me: PrincipalResponse,
  organisation: OrganisationRecord | null,
): SessionPrincipal {
  const role = me.role ?? "agent";
  return {
    userId: me.user_id,
    email: me.email ?? "",
    fullName: me.full_name || me.email || "Member",
    organisationId: me.organisation_id,
    organisationName: organisation?.name ?? "Workspace",
    role,
    membershipId: me.membership_id,
    persona: personaForRole(role),
  };
}

export const useSessionStore = create<SessionState>((set, get) => ({
  status: "unknown",
  principal: null,
  organisations: [],
  pendingMfa: null,

  setPendingMfa: (pending) => set({ pendingMfa: pending }),

  establish: async (accessToken) => {
    setAccessToken(accessToken);
    const me = await api<PrincipalResponse>("/api/v1/auth/me");
    const [organisation, organisations] = await Promise.all([
      api<OrganisationRecord>("/api/v1/organisations/me").catch(() => null),
      api<OrganisationChoice[]>("/api/v1/auth/organisations").catch(() => []),
    ]);
    const principal = toPrincipal(me, organisation);
    set({ status: "ready", principal, organisations });
    return principal;
  },

  completeAuthentication: async (tokens, destination = "auto") => {
    if (tokens.mfa_required) {
      if (!tokens.temp_token) throw new Error("MFA challenge is missing a token.");
      set({
        pendingMfa: {
          tempToken: tokens.temp_token,
          enrollmentRequired: tokens.enrollment_required,
          otpauthUri: tokens.otpauth_uri,
          destination,
        },
      });
      return "/mfa-verify";
    }
    if (!tokens.access_token) throw new Error("Sign-in did not return a session.");
    const principal = await get().establish(tokens.access_token);
    if (destination === "auto" && get().organisations.length > 1) {
      return "/select-organisation";
    }
    return landingForRole(principal.role);
  },

  restore: async () => {
    if (get().status === "ready" && getAccessToken()) return;
    try {
      const tokens = await refreshSession();
      if (!tokens?.access_token) {
        setAccessToken(null);
        set({ status: "anonymous", principal: null, organisations: [] });
        return;
      }
      await get().establish(tokens.access_token);
    } catch {
      setAccessToken(null);
      set({ status: "anonymous", principal: null, organisations: [] });
    }
  },

  logout: async () => {
    try {
      if (getAccessToken()) await api("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // The local session is cleared even when the revoke call fails.
    }
    setAccessToken(null);
    set({
      status: "anonymous",
      principal: null,
      organisations: [],
      pendingMfa: null,
    });
  },
}));
