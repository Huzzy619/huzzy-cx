// S28 · FLEET-10–15 / IA-51: the owner's Overview is a fleet home built from the analytics API.

describe("Overview · fleet home", () => {
  it("tiles, escalation reasons and Needs attention reflect the conversations in the period", () => {
    cy.apiRegister().then((owner) => {
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: `Fleet ${Date.now()}`, count: 6 });
      // Two escalations a person handled, with the AI's handoff reason.
      cy.seedDeskOffer(owner, { interactionStatus: "completed", assignmentStatus: "ended", simulation: false });
      cy.seedDeskOffer(owner, { interactionStatus: "completed", assignmentStatus: "ended", simulation: false });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");

      cy.get('[data-cy="fleet-home"]').should("be.visible");
      cy.contains("button", "Today").should("have.attr", "aria-pressed", "true");
      cy.get('[data-cy="tile-conversations"]').should("contain", "8");
      cy.get('[data-cy="tile-ai-resolved"]').should("contain", "75%");
      cy.get('[data-cy="tile-escalated"]').should("contain", "25%");
      cy.get('[data-cy="fleet-reasons"]').should("contain", "Asked for a person").and("contain", "2");
      cy.get('[data-cy="fleet-attention"]').should("be.visible");

      cy.contains("button", "30 days").click();
      cy.get('[data-cy="tile-conversations"]').should("contain", "8");
    });
  });

  it("agents (no analytics access) don't get the fleet home", () => {
    cy.loginSession("agent").then(() => {
      cy.visitApp("/app");
      cy.get('[data-cy="fleet-home"]').should("not.exist");
    });
  });
});
