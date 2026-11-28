/** Helpers for the Agent Studio specs (S30/S31): agents built through the draft API. */

export const STUDIO_CONFIG = {
  mode: "both",
  greeting: "Hello, thanks for calling. How can I help?",
  language: "en-NG",
  model: "gpt-4o-mini",
  temperature: 0,
  system_prompt: "You are a helpful assistant.\n\n# Goal\n\nHelp callers. Escalate to a human when asked.",
  tools: ["request_human_handoff"],
  max_call_seconds: 600,
  // What the editor's form writes by default, so a single edit is a single change.
  escalation_config: {
    enable_escalation: false,
    trigger_conditions: { customer_asks_for_human: true, query_is_beyond_agent_scope: true },
  },
};

/** Deterministic agent for suite runs: the API's "scripted" model (dev/e2e only). */
export const SCRIPTED_CONFIG = { ...STUDIO_CONFIG, model: "scripted", tools: ["request_human_handoff", "verify_caller_identity"] };

type Session = { organisationId: string; accessToken: string };

export function studioApi(session: Session, method: string, path: string, body?: Cypress.RequestBody) {
  const api = (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
  return cy.request({
    method,
    url: `${api}/api/v1/${session.organisationId}${path}`,
    headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
    body,
    failOnStatusCode: false,
  });
}

/** Create an agent, autosave `config` as its draft and optionally publish it (v1). */
export function createStudioAgent(session: Session, config: Record<string, unknown>, publish = true, name = `Studio ${Date.now()}`) {
  return cy.ensureCentre(session as never).then((centreId) =>
    studioApi(session, "POST", "/voice-agents", { contact_centre_id: centreId, name }).then((created) => {
      const id = created.body.id as string;
      return studioApi(session, "PATCH", `/voice-agents/${id}/draft`, { config }).then(() => {
        if (!publish) return cy.wrap({ id, name });
        return studioApi(session, "POST", `/voice-agents/${id}/publish`).then((res) => {
          expect(res.status, "publish").to.eq(200);
          return cy.wrap({ id, name });
        });
      });
    }),
  );
}
