/// <reference types="cypress" />
/// <reference path="./types.ts" />

import type {
  SeedInteractionOptions,
  AuthSession,
  LoginRole,
  RegisterOptions,
  SeedApproval,
  SeedCustomerInteraction,
  SeedOffer,
} from "./types";

const DEFAULT_VOICE_CONFIG = {
  // "both" offers voice and chat tests; without it the Simulation tab only offers what the mode supports.
  mode: "both",
  greeting: "Hello, thanks for calling Kora CX. How can I help?",
  language: "en-NG",
  // A real model: the chat test calls it, and there is no canned fallback reply.
  model: "gpt-4o-mini",
  temperature: 0.0,
  system_prompt:
    "You are a helpful contact-centre voice assistant for Kora CX.\n\n# Goal\n\nHelp callers resolve their requests efficiently and correctly. Escalate to a human when asked.",
  tools: [
    "search_approved_knowledge",
    "verify_caller_identity",
    "get_support_case",
    "request_human_handoff",
  ],
  max_call_seconds: 600,
};

const FALLBACK_PASSWORD = "Cypress1!Test";

/** Public API origin (Cypress 16 expose — sync, non-secret). */
function apiBaseUrl() {
  return (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
}

/** Test password from env (Cypress 16 cy.env — async, secret). */
function readDefaultPassword() {
  return cy
    .env(["defaultPassword"], { log: false })
    .then(({ defaultPassword }) => (defaultPassword as string) || FALLBACK_PASSWORD);
}

function authUrl(path: string) {
  return `${apiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

function sessionKey(role: LoginRole, email?: string) {
  // bump when session payload shape / restore strategy changes
  return `kora-auth:v3:${role}:${email ?? "auto"}`;
}

/** In-memory token/org cache for tenantRequest within a single loaded support module. */
let authSessionCache: AuthSession | undefined;

function authCredsStorageKey(key: string) {
  return `cypress:auth:${key}`;
}

function persistSessionCreds(key: string, email: string, password: string) {
  return cy.window({ log: false }).then((win) => {
    win.localStorage.setItem(authCredsStorageKey(key), JSON.stringify({ email, password }));
  });
}

// Yields "" when nothing is stored. Never yield undefined here: Cypress would pass the
// previous subject (the window) through instead.
function readSessionEmail(key: string) {
  return cy.window({ log: false }).then<string>((win) => {
    const raw = win.localStorage.getItem(authCredsStorageKey(key));
    if (!raw) return "";
    try {
      return (JSON.parse(raw) as { email?: string }).email ?? "";
    } catch {
      return "";
    }
  });
}

Cypress.Commands.add("uniqueEmail", (prefix = "cypress") => {
  const stamp = `${Date.now()}-${Cypress._.random(1000, 9999)}`;
  return cy.wrap(`${prefix}+${stamp}@example.com`);
});

/**
 * Mark email verified for bootstrap.
 * Uses DB (not HTTP) so suite-wide IP throttle on /email/verify does not 429 loginSession.
 * Pass `{ viaApi: true }` only when intentionally exercising the HTTP verify endpoint.
 */
Cypress.Commands.add(
  "apiVerifyEmail",
  (email: string, accessToken?: string, options: { viaApi?: boolean } = {}) => {
    if (!options.viaApi) {
      return cy.task("db:verifyEmail", { email }).then(() => cy.wrap("db-verified"));
    }

    return cy.task("db:clearAuthThrottles").then(() =>
      cy.task<string>("db:latestOtp", { email, purpose: "verify_email" }).then((code) => {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
        return cy
          .request({
            method: "POST",
            url: authUrl("/api/v1/auth/email/verify"),
            body: { email, code },
            headers,
            failOnStatusCode: false,
          })
          .then((response) => {
            expect(response.status, "email verify").to.be.oneOf([200, 201]);
            return cy.wrap(code);
          });
      }),
    );
  },
);

Cypress.Commands.add("apiRegister", (options: RegisterOptions = {}) => {
  const fullName = options.fullName ?? "Cypress Owner";
  const organisationName = options.organisationName ?? `Cypress Org ${Date.now()}`;
  const phoneNumber = options.phoneNumber ?? `+23480${String(Date.now()).slice(-8)}`;
  const countryCode = options.countryCode ?? "NG";
  const verifyEmail = options.verifyEmail !== false;

  const passwordChain = options.password
    ? cy.wrap(options.password)
    : readDefaultPassword();
  const emailChain = options.email ? cy.wrap(options.email) : cy.uniqueEmail("owner");

  return passwordChain.then((password) =>
    emailChain.then((email) => {
      return cy
        .request({
          method: "POST",
          url: authUrl("/api/v1/auth/register"),
          body: {
            email,
            password,
            full_name: fullName,
            organisation_name: organisationName,
            phone_number: phoneNumber,
            country_code: countryCode,
          },
          failOnStatusCode: false,
        })
        .then((response) => {
          expect(response.status, "register").to.eq(200);
          const accessToken = response.body.access_token as string;
          expect(accessToken, "access_token").to.be.a("string");

          const finish = () =>
            cy
              .request({
                method: "GET",
                url: authUrl("/api/v1/auth/me"),
                headers: { Authorization: `Bearer ${accessToken}` },
              })
              .then((me) => {
                const organisationId = me.body.organisation_id as string;
                return cy
                  .task("db:setOrganisationPlan", {
                    organisationId,
                    planCode: "kora_business_monthly",
                  })
                  .then(() => {
                    const session: AuthSession = {
                      email,
                      password,
                      accessToken,
                      organisationId,
                      role: (me.body.role as string) || "owner",
                      fullName,
                    };
                    authSessionCache = session;
                    return cy.wrap(session);
                  });
              });

          if (!verifyEmail || response.body.email_verified) {
            return finish();
          }

          return cy.apiVerifyEmail(email, accessToken).then(() => finish());
        });
    }),
  );
});

Cypress.Commands.add("apiLogin", (email: string, password?: string) => {
  const passwordChain = password ? cy.wrap(password) : readDefaultPassword();
  return passwordChain.then((pwd) =>
    cy
      .request({
        method: "POST",
        url: authUrl("/api/v1/auth/login"),
        body: { email, password: pwd },
        failOnStatusCode: false,
      })
      .then((response) => {
        expect(response.status, "login").to.eq(200);
        expect(response.body.mfa_required, "mfa_required").to.eq(false);
        const accessToken = response.body.access_token as string;
        return cy
          .request({
            method: "GET",
            url: authUrl("/api/v1/auth/me"),
            headers: { Authorization: `Bearer ${accessToken}` },
          })
          .then((me) => {
            const session: AuthSession = {
              email,
              password: pwd,
              accessToken,
              organisationId: me.body.organisation_id as string,
              role: (me.body.role as string) || "owner",
              fullName: (me.body.full_name as string) || email,
            };
            authSessionCache = session;
            return cy.wrap(session);
          });
      }),
  );
});

Cypress.Commands.add(
  "tenantRequest",
  function tenantRequest<T = unknown>(
    method: string,
    path: string,
    body?: unknown,
    accessToken?: string,
    organisationId?: string,
  ) {
    const run = (token: string, orgId: string) => {
      const suffix = path.startsWith("/") ? path : `/${path}`;
      return cy
        .request({
          method,
          url: authUrl(`/api/v1/${orgId}${suffix}`),
          headers: {
            Authorization: `Bearer ${token}`,
            ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          },
          body: body as Cypress.RequestBody | undefined,
          failOnStatusCode: false,
        })
        .then((response) => {
          expect(response.status, `${method} ${path}`).to.be.lessThan(400);
          return cy.wrap(response.body as T);
        });
    };

    if (accessToken && organisationId) {
      return run(accessToken, organisationId);
    }

    const cached = authSessionCache;
    if (cached?.accessToken && cached?.organisationId) {
      return run(accessToken ?? cached.accessToken, organisationId ?? cached.organisationId);
    }

    throw new Error("tenantRequest requires loginSession or explicit token/org id");
  },
);

Cypress.Commands.add(
  "loginSession",
  (role: LoginRole = "owner", options: { email?: string; password?: string } = {}) => {
    const key = sessionKey(role, options.email);
    const passwordChain = options.password
      ? cy.wrap(options.password)
      : readDefaultPassword();

    return passwordChain.then((password) => {
      const inviteAndAccept = (owner: AuthSession, inviteRole: LoginRole) => {
        const memberEmail = `member-${inviteRole}-${Date.now()}-${Cypress._.random(1000, 9999)}@example.com`;
        const memberName = `Cypress ${inviteRole}`;
        // Free plan = 1 seat (owner). Raise before inviting RBAC personas.
        return cy
          .task("db:setOrganisationPlan", {
            organisationId: owner.organisationId,
            planCode: "kora_business_monthly",
          })
          .then(() =>
            cy
              .request({
                method: "POST",
                url: authUrl(`/api/v1/${owner.organisationId}/organisations/me/users/invite`),
                headers: {
                  Authorization: `Bearer ${owner.accessToken}`,
                  "Content-Type": "application/json",
                },
                body: {
                  email: memberEmail,
                  full_name: memberName,
                  role: inviteRole,
                },
                failOnStatusCode: false,
              })
              .then((inviteResponse) => {
                expect(
                  inviteResponse.status,
                  `invite (${inviteResponse.body?.message || inviteResponse.body?.code || ""})`,
                ).to.be.oneOf([200, 201]);
                const token = inviteResponse.body.invitation_token as string;
                expect(token, "invitation_token").to.be.a("string");

                return cy
                  .request({
                    method: "POST",
                    url: authUrl("/api/v1/auth/invitations/accept"),
                    body: {
                      token,
                      password,
                      full_name: memberName,
                    },
                    failOnStatusCode: false,
                  })
                  .then((acceptResponse) => {
                    expect(acceptResponse.status, "accept invite").to.eq(200);
                    return cy.apiLogin(memberEmail, password);
                  });
              }),
          );
      };

      return cy
        .session(key, () => {
          const bootstrap = options.email
            ? cy.apiLogin(options.email, password)
            : role === "owner"
              ? cy.apiRegister({ password, fullName: "Cypress Owner" })
              : cy.apiRegister({ password, fullName: "Cypress Owner" }).then((owner) =>
                  inviteAndAccept(owner, role),
                );

          bootstrap.then((session) => {
            authSessionCache = session;
            // Persist inside cy.session snapshot so restores survive support-file reloads.
            persistSessionCreds(key, session.email, session.password);
            cy.request({
              method: "POST",
              url: authUrl("/api/v1/auth/login"),
              body: { email: session.email, password: session.password },
            });
          });
        })
        .then(() => {
          // Prefer refresh cookie from cy.session; fall back to persisted creds / explicit email.
          return cy
            .request({
              method: "POST",
              url: authUrl("/api/v1/auth/refresh"),
              failOnStatusCode: false,
            })
            .then((refresh) => {
              if (refresh.status === 200 && refresh.body?.access_token) {
                const accessToken = refresh.body.access_token as string;
                return cy
                  .request({
                    method: "GET",
                    url: authUrl("/api/v1/auth/me"),
                    headers: { Authorization: `Bearer ${accessToken}` },
                  })
                  .then((me) => {
                    const session: AuthSession = {
                      email: (me.body.email as string) || options.email || "",
                      password,
                      accessToken,
                      organisationId: me.body.organisation_id as string,
                      role: (me.body.role as string) || role,
                      fullName: (me.body.full_name as string) || "",
                    };
                    expect(session.email, "session email").to.be.a("string").and.not.be.empty;
                    authSessionCache = session;
                    return persistSessionCreds(key, session.email, session.password).then(() =>
                      cy.wrap(session),
                    );
                  });
              }

              const resolveEmail = options.email
                ? cy.wrap(options.email)
                : readSessionEmail(key);
              return resolveEmail.then((email) => {
                expect(email, "session email").to.be.a("string").and.not.be.empty;
                return cy.apiLogin(email, password).then((session) => {
                  authSessionCache = session;
                  return persistSessionCreds(key, session.email, session.password).then(() =>
                    cy.wrap(session),
                  );
                });
              });
            });
        });
    });
  },
);

function hideDevOverlays() {
  cy.document().then((doc) => {
    if (doc.head.querySelector("[data-cy-hide-overlays]")) return;
    const style = doc.createElement("style");
    style.setAttribute("data-cy-hide-overlays", "1");
    style.textContent = `
      [data-next-badge-root],
      [data-nextjs-dev-indicator],
      [data-issues-collapse],
      nextjs-portal {
        display: none !important;
        pointer-events: none !important;
      }
    `;
    doc.head.appendChild(style);
  });
}

Cypress.Commands.add("visitApp", (path: string) => {
  cy.visit(path);
  hideDevOverlays();
  cy.contains("Checking your session…").should("not.exist");
});

/**
 * Open a Radix Select by its trigger and choose an option by its visible label.
 * Radix selects on pointerup, which cy.click() doesn't send, so choose with the keyboard:
 * focus the option and press Enter (the same path keyboard and screen-reader users take).
 */
Cypress.Commands.add("selectByLabel", (trigger: string, label: string | RegExp) => {
  cy.get(trigger).click();
  cy.get("[role='listbox']").should("be.visible");
  cy.contains("[role='option']", label).focus();
  cy.get("body").type("{enter}");
  cy.get("[role='listbox']").should("not.exist");
  // The page unlocks after a select closes, unless the select lives inside an open dialog (which locks it itself).
  cy.get("body").then(($body) => {
    if (!$body.find("[role='dialog']").length) cy.wrap($body).should("not.have.attr", "data-scroll-locked");
  });
});

/** Open a Radix Select and pick the first option; wait for listbox to fully close. */
Cypress.Commands.add("pickSelectOption", (comboboxIndex = 0) => {
  cy.get("[role='combobox']").eq(comboboxIndex).click({ force: true });
  cy.get("[role='listbox']").should("be.visible");
  cy.get("[role='listbox'] [role='option']").first().click({ force: true });
  cy.get("body").then(($body) => {
    if ($body.find("[role='listbox']").length) {
      cy.wrap($body).type("{esc}", { force: true });
    }
  });
  cy.get("[role='listbox']").should("not.exist");
});

Cypress.Commands.add("enrollTotp", (email: string) => {
  return cy.task<{ secret: string }>("db:enrollTotp", { email });
});

Cypress.Commands.add("totpCode", (secret: string) => {
  return cy
    .task<{ code: string }>("db:totpCode", { secret })
    .then((result) => cy.wrap(result.code));
});

Cypress.Commands.add(
  "seedDeskOffer",
  (session: AuthSession, options: { interactionStatus?: string; assignmentStatus?: string; ageSeconds?: number; simulation?: boolean; channel?: string; windowExpired?: boolean } = {}) => {
    return cy.task<SeedOffer>("db:seedDeskOffer", {
      organisationId: session.organisationId,
      agentEmail: session.email,
      ...options,
    });
  },
);

Cypress.Commands.add("seedApproval", (session: AuthSession) => {
  return cy.task<SeedApproval>("db:seedApproval", {
    organisationId: session.organisationId,
    initiatorEmail: session.email,
  });
});

Cypress.Commands.add(
  "seedCustomerInteraction",
  (session: AuthSession, options: SeedInteractionOptions = {}) => {
    return cy.task<SeedCustomerInteraction>("db:seedCustomerInteraction", {
      organisationId: session.organisationId,
      ...options,
    });
  },
);

Cypress.Commands.add(
  "seedQualityReview",
  (session: AuthSession, interactionId: string, options: { score?: number; rubric?: string } = {}) => {
    return cy.task<{ evaluation_id: string }>("db:seedQualityReview", {
      organisationId: session.organisationId,
      interactionId,
      ...options,
    });
  },
);

/** Put the session's organisation on a plan. apiRegister defaults to Business; use "kora_default" for Free. */
Cypress.Commands.add("setPlan", (session: AuthSession, planCode: string) => {
  return cy.task("db:setOrganisationPlan", { organisationId: session.organisationId, planCode });
});

Cypress.Commands.add("ensureCentre", (session: AuthSession) => {
  return cy
    .request({
      method: "GET",
      url: authUrl(`/api/v1/${session.organisationId}/contact-centres`),
      headers: { Authorization: `Bearer ${session.accessToken}` },
    })
    .then((response) => {
      const items = response.body.items ?? response.body;
      if (Array.isArray(items) && items[0]?.id) {
        return cy.wrap(items[0].id as string);
      }
      return cy
        .request({
          method: "POST",
          url: authUrl(`/api/v1/${session.organisationId}/contact-centres`),
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            "Content-Type": "application/json",
          },
          body: { name: `Centre ${Date.now()}`, timezone: "Africa/Lagos" },
        })
        .then((created) => cy.wrap(created.body.id as string));
    });
});

Cypress.Commands.add(
  "createPublishedVoiceAgent",
  (session: AuthSession, name = `Agent ${Date.now()}`) => {
    return cy.ensureCentre(session).then((centreId) => {
      return cy
        .request({
          method: "POST",
          url: authUrl(`/api/v1/${session.organisationId}/voice-agents`),
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            "Content-Type": "application/json",
          },
          body: { contact_centre_id: centreId, name },
        })
        .then((created) => {
          const agentId = created.body.id as string;
          return cy
            .request({
              method: "POST",
              url: authUrl(`/api/v1/${session.organisationId}/voice-agents/${agentId}/versions`),
              headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
              },
              body: { config: DEFAULT_VOICE_CONFIG },
            })
            .then((version) => {
              const versionId = version.body.id as string;
              return cy
                .request({
                  method: "POST",
                  url: authUrl(
                    `/api/v1/${session.organisationId}/voice-agents/${agentId}/publish?version_id=${versionId}`,
                  ),
                  headers: { Authorization: `Bearer ${session.accessToken}` },
                })
                .then(() =>
                  cy.wrap({
                    id: agentId,
                    name,
                    contact_centre_id: centreId,
                  }),
                );
            });
        });
    });
  },
);

/**
 * Run axe-core in the page (no cypress-axe: it doesn't support Cypress 16).
 * Fails listing each violation's rule, impact and first target. Defaults to serious + critical impacts.
 */
Cypress.Commands.add(
  "checkA11y",
  (options: { rules?: string[]; impacts?: string[]; context?: string; exclude?: string[] } = {}) => {
    const impacts = options.impacts ?? ["serious", "critical"];
    // Let finite entrance animations (fade/reveal) settle first: mid-fade text is semi-transparent and
    // axe would report a contrast failure that no user sees. Looping animations are left running.
    cy.document({ log: false }).then((doc) =>
      cy.wrap(
        Promise.all(
          doc
            .getAnimations()
            .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
            .map((a) => a.finished.catch(() => undefined)),
        ),
        { log: false, timeout: 10000 },
      ),
    );
    cy.readFile("node_modules/axe-core/axe.min.js", { log: false }).then((source: string) =>
      cy.window({ log: false }).then((win) => {
        const w = win as unknown as { axe?: { run: (ctx: unknown, opts: unknown) => Promise<{ violations: AxeViolation[] }> } };
        if (!w.axe) win.eval(source);
        const runOnly = options.rules ? { type: "rule", values: options.rules } : undefined;
        return cy
          .wrap(
            w.axe!.run(
              { include: [options.context ?? "html"], exclude: (options.exclude ?? []).map((sel) => [sel]) },
              runOnly ? { runOnly } : {},
            ),
            { log: false, timeout: 30000 },
          )
          .then((result) => {
            const violations = (result as { violations: AxeViolation[] }).violations.filter((v) =>
              impacts.includes(v.impact ?? ""),
            );
            const summary = violations
              .map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)
              .join("\n");
            expect(violations.length, `axe violations\n${summary}`).to.eq(0);
          });
      }),
    );
  },
);

type AxeViolation = { id: string; impact?: string; nodes: { target: string[] }[] };
