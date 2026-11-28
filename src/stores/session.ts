import { create } from "zustand";

import {
  api,
  getAccessToken,
  refreshSession,
  setAccessToken,
  setOrganisationId,
  type OrganisationChoice,
  type OrganisationRecord,
  type Page,
  type MfaMethod,
  type Principal as PrincipalResponse,
  type TokenResponse,
} from "@/lib/api";
import { setWorkspaceTimeZone } from "@/lib/format";
import { landingForRole, personaForRole } from "@/lib/roles";
import type { Persona } from "@/lib/persona";

export type PendingMfa = {
  tempToken: string;
  methods: MfaMethod[];
  defaultMethod: MfaMethod | null;
  maskedEmail: string | null;
  maskedPhone: string | null;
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
  phoneNumber: string | null;
  mfaEnabled: boolean;
  emailVerified: boolean;
  /** Organisation default_timezone; dates render in it (CMP-64). */
  timeZone: string | null;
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
  // No role means no workspace: personaForRole("") fails closed (IA-02).
  const role = me.role ?? "";
  return {
    userId: me.user_id,
    email: me.email ?? "",
    fullName: me.full_name || me.email || "Member",
    organisationId: me.organisation_id,
    organisationName: organisation?.name ?? "Workspace",
    role,
    membershipId: me.membership_id,
    persona: personaForRole(role),
    phoneNumber: me.phone_number ?? null,
    mfaEnabled: Boolean(me.mfa_enabled),
    emailVerified: me.email_verified ?? true,
    timeZone: organisation?.default_timezone || null,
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
    setOrganisationId(me.organisation_id);
    const [organisation, organisations] = await Promise.all([
      api<OrganisationRecord>(`/api/v1/${me.organisation_id}/organisations/me`).catch(
        () => null,
      ),
      api<Page<OrganisationChoice>>("/api/v1/auth/organisations")
        .then((page) => page.items ?? [])
        .catch(() => [] as OrganisationChoice[]),
    ]);
    const principal = toPrincipal(me, organisation);
    setWorkspaceTimeZone(principal.timeZone);
    set({ status: "ready", principal, organisations });
    return principal;
  },

  completeAuthentication: async (tokens, destination = "auto") => {
    if (tokens.mfa_required) {
      if (!tokens.temp_token) throw new Error("MFA challenge is missing a token.");
      set({
        pendingMfa: {
          tempToken: tokens.temp_token,
          methods: tokens.methods ?? [],
          defaultMethod: tokens.default_method ?? null,
          maskedEmail: tokens.masked_email ?? null,
          maskedPhone: tokens.masked_phone ?? null,
          destination,
        },
      });
      return "/mfa-verify";
    }
    if (!tokens.access_token) throw new Error("Sign-in did not return a session.");
    const principal = await get().establish(tokens.access_token);
    set({ pendingMfa: null });
    const next =
      destination === "auto" && get().organisations.length > 1
        ? "/select-organisation"
        : landingForRole(principal.role);
    if (tokens.mfa_setup_prompt) {
      return `/setup-mfa?next=${encodeURIComponent(next)}`;
    }
    return next;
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
