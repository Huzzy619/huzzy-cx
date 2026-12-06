// S17 · SPACE-30 / INT-61/62 / INT-33 / SPACE-10: context before accept; expiry is amber, not success.

const available = () => {
  cy.get('header [data-cy="presence-select"]').click();
  cy.contains('[role="menuitem"]', /^Available$/).click();
};

describe("Desk · offer card", () => {
  // S21: below 1280 px Zone 1 collapses to a summary strip; this spec checks the full identity rail.
  beforeEach(() => cy.viewport(1400, 900));

  it("before accept the card shows why the AI handed over, what it did, ID&V state and a countdown", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      available();
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="desk-offer"]').first().within(() => {
        cy.get('[data-cy="offer-reason"]').invoke("text").should("match", /customer asked for a person/i);
        cy.get('[data-cy="offer-summary"]').should("contain", "Looked up the account").and("have.attr", "data-provenance", "ai");
        cy.get('[data-cy="offer-idv"]').should("contain", "ID&V unknown");
        cy.get('[data-cy="offer-countdown"]').invoke("text").should("match", /^\d:\d{2}$/);
      });
    });
  });

  it("after accept, Zone 1 shows four-state ID&V and the handoff reason", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      available();
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="desk-verification"]').should("contain", "ID&V unknown");
      cy.get('[data-cy="desk-handoff-reason"]').invoke("text").should("match", /customer asked for a person/i);
    });
  });

  it("an offer that times out leaves the list with an amber notice, never a success tick", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      available();
      cy.seedDeskOffer(agent, { ageSeconds: 120 });
      cy.get('[data-cy="desk-offer"]').should("have.length.at.least", 1);
      cy.task("db:expireStaleOffers");
      cy.get('[data-cy="offer-expired-notice"]', { timeout: 8000 }).should("contain", "timed out").and("have.class", "text-degraded");
    });
  });

  it("a call answered on the agent's phone says so on the web desk (M08)", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      available();
      cy.seedDeskOffer(agent).then((offer) => {
        cy.get('[data-cy="desk-offer"]').should("have.length.at.least", 1);
        cy.task("db:sendRingCancelled", { organisationId: agent.organisationId, assignmentId: offer.assignment_id, answeredOn: "phone" });
      });
      cy.get('[data-cy="answered-on-phone-notice"]', { timeout: 8000 }).should("contain", "Answered on your phone");
    });
  });
});
