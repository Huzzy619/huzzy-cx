// S19 · SPACE-40–43 / IA-12 / IA-30: the Floor is the supervisor's live home.

describe("Supervisor · Floor", () => {
  it("shows waiting, people and live conversations, and updates without a reload", () => {
    cy.loginSession("supervisor").then((supervisor) => {
      cy.seedDeskOffer(supervisor);
      const live = `AI caller ${Date.now()}`;
      cy.seedCustomerInteraction(supervisor, { simulation: false, customerName: live, status: "in_progress" });

      cy.visitApp("/app");
      cy.get("aside").contains("a", "Floor").click();
      cy.location("pathname").should("eq", "/app/supervisor");
      cy.get('[data-cy="kpi-waiting"]').invoke("text").then((text) => {
        const before = Number(text);
        expect(before).to.be.at.least(1);
        cy.get('[data-cy="floor-queues"]').should("contain", "Waiting");
        cy.get('[data-cy="floor-people"] [data-cy="person-row"]').should("have.length.at.least", 1);
        cy.get('[data-cy="floor-live"]').contains("tr", live).should("contain", "AI agent");

        cy.seedDeskOffer(supervisor);
        cy.get('[data-cy="kpi-waiting"]', { timeout: 20000 }).should("have.text", String(before + 1));
      });
      cy.get('[data-cy="floor-live"]').contains("tr", live).find("a").first().click();
      cy.location("pathname").should("match", /^\/app\/interactions\//);
    });
  });

  it("supervisors land on the Floor; queues are still managed from it", () => {
    cy.loginSession("supervisor").then(() => {
      cy.visitApp("/app/supervisor");
      cy.contains("a", "Manage queues").click();
      cy.location("pathname").should("eq", "/app/supervisor/queues");
    });
  });
});
