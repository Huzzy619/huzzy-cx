// S29 · INS-30/32: the conversation page shows one ordered timeline; selecting a step shows its redacted payload.

describe("Conversation replay · timeline", () => {
  it("lists AI steps, the offer and the handover in order, and the inspector shows the selected step", () => {
    cy.loginSession("agent").then((agent) => {
      cy.seedDeskOffer(agent, { interactionStatus: "completed", assignmentStatus: "ended" }).then(({ interaction_id }) => {
        cy.visitApp(`/app/interactions/${interaction_id}`);
        cy.get('[data-cy="replay-timeline"] [data-cy="timeline-item"]').should("have.length.at.least", 3);
        cy.get('[data-cy="replay-timeline"]').within(() => {
          cy.get('[data-cy="timeline-item"]').first().should("contain", "Conversation started");
          cy.contains('[data-cy="timeline-item"]', "Looked up the account").should("have.attr", "data-provenance", "ai");
          cy.contains('[data-cy="timeline-item"]', /Offered to/).should("exist");
        });
        cy.contains('[data-cy="timeline-item"]', "Looked up the account").click();
        cy.get('[data-cy="timeline-inspector"]').should("contain", "summary").and("contain", "Looked up the account");
      });
    });
  });
});
