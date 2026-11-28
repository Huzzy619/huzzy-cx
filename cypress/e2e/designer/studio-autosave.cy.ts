import { createStudioAgent, STUDIO_CONFIG } from "../../support/studio";

describe("Agent Studio autosave (STUDIO-11, INT-43)", () => {
  it("saves the greeting without Save, persists it, and shows the draft ahead of live", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG).then((agent) => {
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="studio-draft-badge"]').should("contain", "Live · v1");
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").clear().type("Good morning, caller");
        cy.get('[data-cy="save-state"]').should("contain", "Saving…");
        cy.get('[data-cy="save-state"]', { timeout: 3000 }).should("contain", "Saved");
        cy.reload();
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").should("have.value", "Good morning, caller");
        cy.get('[data-cy="studio-draft-badge"]').should("contain", "1 change ahead of v1");
      });
    });
  });
});
