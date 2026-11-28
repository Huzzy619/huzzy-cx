import { createStudioAgent, STUDIO_CONFIG } from "../../support/studio";

describe("Agent Studio lint (STUDIO-13)", () => {
  it("warns on Core when the escalation path is removed", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG).then((agent) => {
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="lint-item"][data-key="no_escalation"]').should("not.exist");
        cy.get('[data-cy="studio-rail-tools"]').click();
        cy.get('[data-cy="studio-section"]').contains("label", "request_human_handoff").find("input").uncheck();
        cy.get('[data-cy="studio-rail-core"]').click();
        cy.get('[data-cy="lint-item"][data-key="no_escalation"]').should("contain", "No escalation path");
        cy.get('[data-cy="studio-rail-core"]').should("have.attr", "data-state", "warning");
      });
    });
  });
});
