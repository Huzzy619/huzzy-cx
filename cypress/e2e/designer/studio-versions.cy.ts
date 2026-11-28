import { createStudioAgent, STUDIO_CONFIG, studioApi } from "../../support/studio";

describe("Agent Studio versions (STUDIO-40–42)", () => {
  it("diffs the prompt line and rolls back to v1 as v3", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG).then((agent) => {
        const v2 = { ...STUDIO_CONFIG, system_prompt: STUDIO_CONFIG.system_prompt.replace("Help callers.", "Help callers quickly.") };
        studioApi(session, "PATCH", `/voice-agents/${agent.id}/draft`, { config: v2 });
        studioApi(session, "POST", `/voice-agents/${agent.id}/publish`).its("status").should("eq", 200);
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="studio-rail-versions"]').click();
        cy.get('[data-cy="version-row"]').should("have.length", 2);
        cy.get('[data-cy="diff-field"][data-field="system_prompt"]').within(() => {
          cy.get('[data-cy="diff-line-remove"]').should("contain", "Help callers.");
          cy.get('[data-cy="diff-line-add"]').should("contain", "Help callers quickly.");
        });
        cy.get('[data-cy="version-row"][data-version="1"]').find('[data-cy="version-rollback"]').click();
        cy.get('[role="dialog"]').contains("button", /Confirm rollback/i).click();
        cy.contains("v3 is live with v1’s settings").should("be.visible");
        cy.get('[data-cy="version-row"][data-version="3"]').should("contain", "Live").and("contain", "rollback of v1");
        studioApi(session, "GET", `/voice-agents/${agent.id}/draft`).its("body.live.config.system_prompt").should("eq", STUDIO_CONFIG.system_prompt);
      });
    });
  });
});
