// S24 · IA-31 / INS-01–03: one Conversations list with saved views; History and Activity redirect to it.

describe("Conversations", () => {
  it("an agent lands on Mine; All widens it; History redirects here", () => {
    cy.loginSession("agent").then((agent) => {
      const unique = `${Date.now()}`;
      cy.seedDeskOffer(agent, { interactionStatus: "completed", assignmentStatus: "ended" });
      cy.seedCustomerInteraction(agent, { simulation: false, customerName: `AI only ${unique}` });

      cy.visitApp("/app");
      cy.get("aside").contains("a", "My conversations").click();
      cy.location("pathname").should("eq", "/app/interactions");
      cy.get('[data-cy="view-mine"]').should("have.attr", "aria-pressed", "true");
      cy.get("tbody").should("contain", "E2E Customer").and("not.contain", `AI only ${unique}`);

      cy.get('[data-cy="view-all"]').click();
      cy.location("search").should("contain", "view=all");
      cy.get("tbody").should("contain", `AI only ${unique}`);

      cy.visitApp("/app/workspace/history");
      cy.location("pathname").should("eq", "/app/interactions");
    });
  });

  it("owner defaults to All; Simulations shows only simulation tests; Activity redirects here", () => {
    cy.loginSession("owner").then((owner) => {
      const unique = `${Date.now()}`;
      cy.seedCustomerInteraction(owner, { simulation: true, customerName: `Sim ${unique}` });
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: `Live ${unique}` });
      cy.visitApp("/app/activity");
      cy.location("pathname").should("eq", "/app/interactions");
      cy.get('[data-cy="view-all"]').should("have.attr", "aria-pressed", "true");
      cy.get('[data-cy="view-simulations"]').click();
      cy.get("tbody").should("contain", `Sim ${unique}`).and("not.contain", `Live ${unique}`);
    });
  });
});
