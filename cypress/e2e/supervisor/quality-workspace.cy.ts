// S29 quality review workspace (INS-40): evidence, reviewer notes, agent acknowledgement.

describe("Quality review workspace", () => {
  it("shows evidence per dimension, takes a reviewer note, and the agent acknowledges", () => {
    cy.loginSession("agent").then((agent) => {
      cy.seedDeskOffer(agent, { interactionStatus: "completed", assignmentStatus: "ended" }).then((offer) => {
        cy.task<{ evaluation_id: string }>("db:seedGradedReview", {
          organisationId: agent.organisationId,
          interactionId: offer.interaction_id,
        }).then(({ evaluation_id }) => {
          const note = `Verify ID before quoting fees ${Date.now()}`;

          cy.loginSession("supervisor");
          cy.visitApp(`/app/supervisor/qa-studio/${evaluation_id}`);
          cy.contains("Greeting & ID&V", { timeout: 20000 }).parent().should("contain", "8/20");
          cy.get('[role="progressbar"]').should("have.length", 5);
          cy.get('[data-cy="qa-evidence"]').should("have.length", 2);
          cy.contains('[data-cy="qa-evidence"]', "Skipped the date-of-birth check").should("contain", "0:06");
          cy.contains('[data-cy="qa-agent-response"]', /hasn.t responded yet/i).should("be.visible");

          cy.get('[data-cy="qa-note-input"]').type(note);
          cy.get('[data-cy="qa-note-save"]').click();
          cy.contains('[data-cy="qa-notes"]', note).should("be.visible");

          cy.loginSession("agent");
          cy.visitApp(`/app/interactions/${offer.interaction_id}`);
          cy.get('[data-cy="conversation-quality"]', { timeout: 20000 }).within(() => {
            cy.contains("61/100").should("be.visible");
            cy.contains(note).should("be.visible");
            cy.get('[data-cy="qa-note-input"]').should("not.exist");
            cy.get('[data-cy="qa-ack"]').click();
            cy.contains(/Acknowledged by the agent/i).should("be.visible");
            cy.get('[data-cy="qa-ack"]').should("not.exist");
          });
        });
      });
    });
  });
});
