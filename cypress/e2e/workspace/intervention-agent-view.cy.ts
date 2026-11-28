// S26 · INT-81: the agent sees a strip and a timeline event when a supervisor whispers, and when they leave.

describe("Desk · supervisor intervention, agent view", () => {
  it("shows the whisper strip and timeline events for the active call only", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.seedDeskOffer(agent).then((seed) => {
        cy.get('[data-cy="offer-accept"]').first().click();
        cy.get('[data-cy="desk-dock"]').should("be.visible");

        const emit = (type: string, payload: Record<string, unknown>) =>
          cy.window().then((win) => {
            (win as unknown as { __koraRealtime: { emit: (frame: unknown) => void } }).__koraRealtime.emit({ type, payload });
          });

        // A frame for another conversation changes nothing.
        emit("intervention.started", { interaction_id: "00000000-0000-0000-0000-000000000000", mode: "whisper" });
        cy.get('[data-cy="agent-intervention-strip"]').should("not.exist");

        emit("intervention.started", { interaction_id: seed.interaction_id, mode: "whisper" });
        cy.get('[data-cy="agent-intervention-strip"]')
          .should("have.attr", "data-mode", "whisper")
          .and("have.class", "text-degraded")
          .and("contain", "Only you can hear them");
        cy.get('[data-cy="desk-timeline"]').should("contain", "Your supervisor is whispering");

        emit("intervention.changed", { interaction_id: seed.interaction_id, mode: "barge", previous_mode: "whisper" });
        cy.get('[data-cy="agent-intervention-strip"]').should("have.class", "text-critical").and("contain", "Everyone can hear them");

        emit("intervention.ended", { interaction_id: seed.interaction_id, mode: "barge", ended_reason: "stopped" });
        cy.get('[data-cy="agent-intervention-strip"]').should("not.exist");
        cy.get('[data-cy="desk-timeline"]').should("contain", "Your supervisor left the call");
      });
    });
  });
});
