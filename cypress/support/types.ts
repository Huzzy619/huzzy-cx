export type AuthSession = {
  email: string;
  password: string;
  accessToken: string;
  organisationId: string;
  role: string;
  fullName: string;
};

export type RegisterOptions = {
  email?: string;
  password?: string;
  fullName?: string;
  organisationName?: string;
  phoneNumber?: string;
  countryCode?: string;
  verifyEmail?: boolean;
};

export type LoginRole = "owner" | "admin" | "supervisor" | "agent" | "qa" | "finance";

export type SeedOffer = {
  interaction_id: string;
  assignment_id: string;
  agent_profile_id: string;
  from_number: string;
};

export type SeedApproval = {
  action_id: string;
  interaction_id: string;
};

export type SeedInteractionOptions = {
  /** completed | in_progress | abandoned */
  status?: string;
  simulation?: boolean;
  durationSeconds?: number;
  disposition?: string;
  customerName?: string;
  /** Create this many identical interactions in one call. */
  count?: number;
  /** Leave the start/answer/end times empty (queued or ringing). */
  notStarted?: boolean;
};

export type SeedCustomerInteraction = {
  customer_id: string;
  interaction_id: string;
  customer_name: string;
};

declare global {
  namespace Cypress {
    interface Chainable {
      apiRegister(options?: RegisterOptions): Chainable<AuthSession>;
      apiVerifyEmail(
        email: string,
        accessToken?: string,
        options?: { viaApi?: boolean },
      ): Chainable<string>;
      apiLogin(email: string, password?: string): Chainable<AuthSession>;
      loginSession(
        role?: LoginRole,
        options?: { email?: string; password?: string },
      ): Chainable<AuthSession>;
      tenantRequest<T = unknown>(
        method: string,
        path: string,
        body?: unknown,
        accessToken?: string,
        organisationId?: string,
      ): Chainable<T>;
      uniqueEmail(prefix?: string): Chainable<string>;
      /** axe-core check; defaults to serious + critical impacts across the whole page. */
      checkA11y(options?: { rules?: string[]; impacts?: string[]; context?: string; exclude?: string[] }): Chainable<void>;
      visitApp(path: string): Chainable<void>;
      pickSelectOption(comboboxIndex?: number): Chainable<void>;
      enrollTotp(email: string): Chainable<{ secret: string }>;
      totpCode(secret: string): Chainable<string>;
      seedDeskOffer(session: AuthSession, options?: { interactionStatus?: string; assignmentStatus?: string; ageSeconds?: number; simulation?: boolean; channel?: string; windowExpired?: boolean }): Chainable<SeedOffer>;
      seedApproval(session: AuthSession): Chainable<SeedApproval>;
      seedCustomerInteraction(
        session: AuthSession,
        options?: SeedInteractionOptions,
      ): Chainable<SeedCustomerInteraction>;
      seedQualityReview(
        session: AuthSession,
        interactionId: string,
        options?: { score?: number; rubric?: string },
      ): Chainable<{ evaluation_id: string }>;
      /** Free plan = "kora_default". apiRegister defaults to Business. */
      setPlan(session: AuthSession, planCode: string): Chainable<unknown>;
      ensureCentre(session: AuthSession): Chainable<string>;
      /** Choose a Radix Select option by label using the keyboard (cy.click doesn't trigger pointerup). */
      selectByLabel(trigger: string, label: string | RegExp): Chainable<void>;
      createPublishedVoiceAgent(
        session: AuthSession,
        name?: string,
      ): Chainable<{ id: string; name: string; contact_centre_id: string }>;
    }
  }
}

export {};
