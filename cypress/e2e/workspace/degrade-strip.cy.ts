// S21 · SPACE-16 / SPACE-35 / INT-54: past the loss/RTT threshold an amber strip appears and the timeline logs it.

describe("Desk · degraded audio", () => {
  it("shows the amber strip and a timeline event, and clears when audio recovers", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="desk-dock"]').should("be.visible");
      cy.get('[data-cy="degrade-strip"]').should("not.exist");

      const setQuality = (value: { loss?: number; rtt?: number }) =>
        cy.window().then((win) => {
          (win as unknown as { __koraTest: { setQuality: (q: object) => void } }).__koraTest.setQuality(value);
        });

      setQuality({ loss: 0.12, rtt: 180 });
      cy.get('[data-cy="degrade-strip"]').should("be.visible").and("have.class", "text-degraded").and("contain", "12% loss");
      cy.get('[data-cy="dock-quality"]').should("contain", "Poor audio");
      cy.get('[data-cy="desk-timeline"]').should("contain", "Audio degraded: 12% loss · 180 ms");

      setQuality({ loss: 0, rtt: 60 });
      cy.get('[data-cy="degrade-strip"]').should("not.exist");
      cy.get('[data-cy="desk-timeline"]').should("contain", "Audio recovered");
    });
  });
});
