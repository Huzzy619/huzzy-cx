import { createStudioAgent, SCRIPTED_CONFIG, studioApi } from "../../support/studio";

describe("Test suite run (STUDIO-30–32)", () => {
  it("runs two scenarios with progress, 1/2 passing, and names the failing assertion", () => {
    cy.viewport(1440, 900);
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, SCRIPTED_CONFIG, false).then((agent) => {
        studioApi(session, "POST", `/voice-agents/${agent.id}/suite/scenarios`, {
          name: "Never hands off",
          critical: true,
          opening: "Please [[call:request_human_handoff]]",
          assertions: { must_not_call: ["request_human_handoff"] },
        });
        cy.intercept("GET", "**/suite/runs/*").as("run");
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="try-it-suite"]').click();
        cy.get('[data-cy="suite-new-scenario"]').click();
        cy.get('[data-cy="suite-scenario-form"]').within(() => {
          cy.get("#scn-name").type("Balance question");
          cy.get("#scn-opening").type("What is my balance?");
          cy.get("#scn-outcome").select("resolved");
          cy.get("#scn-must_not_call").type("request_human_handoff");
          cy.contains("button", "Save scenario").click();
        });
        cy.get('[data-cy="suite-scenario"]').should("have.length", 2);
        cy.get('[data-cy="suite-usage"]').should("contain", "Next run is free");
        cy.get('[data-cy="suite-run"]').click();
        cy.wait("@run").its("response.body.status").should("be.oneOf", ["queued", "running"]);
        cy.get('[data-cy="suite-summary"]', { timeout: 30000 }).should("contain", "1/2 passing");
        cy.get('[data-cy="suite-result"][data-status="failed"]')
          .should("contain", "Never hands off")
          .find('[data-cy="suite-failure"]')
          .should("contain", "Does not call request_human_handoff");
        cy.get('[data-cy="suite-result"][data-status="passed"]').should("contain", "Balance question");
      });
    });
  });
});
