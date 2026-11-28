// S33 · ACT-10–12: every template creates an agent with a five-scenario starter suite; mock tools block publishing.

export {};

const TEMPLATES = ["card_block", "delivery_status", "appointment_booking", "order_status", "blank"];

describe("Agent templates", () => {
  it("each template creates an agent with its five-scenario starter suite", () => {
    cy.apiRegister().then((owner) => {
      const api = (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
      const headers = { Authorization: `Bearer ${owner.accessToken}` };
      cy.ensureCentre(owner).then(() => {
        TEMPLATES.forEach((key) => {
          cy.request({
            method: "POST",
            url: `${api}/api/v1/${owner.organisationId}/voice-agents/from-template`,
            headers,
            body: { template_key: key },
          }).then((created) => {
            expect(created.status).to.eq(201);
            cy.request({
              url: `${api}/api/v1/${owner.organisationId}/voice-agents/${created.body.agent_id}/scenarios`,
              headers,
            }).then((groups) => {
              const items = (groups.body.items ?? groups.body) as { id: string; scenarios: unknown[] }[];
              const suite = items.find((group) => group.id === created.body.starter_suite_id);
              expect(suite, `${key} starter suite`).to.exist;
              expect(suite!.scenarios).to.have.length(5);
            });
          });
        });
      });
    });
  });

  it("the catalogue labels mock data, and publishing is blocked until the mock tool is confirmed", () => {
    cy.apiRegister().then((owner) => {
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app/designer/voice-agents/templates");
      cy.get('[data-cy="template-catalogue"]').should("be.visible");
      TEMPLATES.forEach((key) => cy.get(`[data-cy="template-${key}"]`).should("exist"));

      cy.get('[data-cy="template-card_block"]').then(($card) => {
        // The mock bank is only bound where the Mockoon source is connected (local and CI).
        if (!$card.find('[data-cy="mock-tool-badge"]').length) {
          cy.log("Mock bank not connected in this environment; nothing to gate.");
          return;
        }
        cy.get('[data-cy="template-use-card_block"]').click();
        cy.location("pathname", { timeout: 30000 }).should("match", /voice-agents\/[0-9a-f-]{36}$/);
        cy.get('[data-cy="mock-tools-notice"]').should("contain", "Mock data");
        // S30: no Configure tab any more; Publish sits in the studio header.
        cy.get('[data-cy="voice-agent-publish"]').should("be.disabled");
        cy.contains(/Replace or confirm mock-data tools/).should("be.visible");
        cy.get('[data-cy="mock-tools-confirm"]').click();
        cy.get('[data-cy="mock-tools-confirmed"]').should("be.visible");
        cy.contains(/Replace or confirm mock-data tools/).should("not.exist");
      });
    });
  });
});
