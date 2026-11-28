// S17 · INT-21 / INT-71: warm transfer needs a note; the note and mode reach the API; outcomes come from the catalogue.

describe("Desk · transfer and wrap-up catalogue", () => {
  // The full four-zone desk needs ≥ 1280px (S21 · SPACE-36); narrower widths have their own spec.
  beforeEach(() => cy.viewport(1400, 900));

  it("warm transfer is disabled until there is a note, and sends mode + note; cold explains no briefing", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      const destination = `Billing desk ${Date.now()}`;
      cy.task("db:seedQueue", { organisationId: agent.organisationId, name: destination });
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="dock-transfer"]').click();
      cy.get('[role="dialog"]').contains('[role="radio"]', destination).click();
      cy.get('[role="dialog"]').within(() => {
        cy.get('[data-cy="transfer-mode-cold"]').click();
        cy.contains("won’t get a briefing").should("be.visible");
        cy.get('[data-cy="transfer-mode-warm"]').click();
        cy.contains("button", /^Transfer$/).should("be.disabled");
        cy.get('[data-cy="transfer-note"]').type("Wants a refund of ₦45,000; ID&V not done");
      });
      cy.intercept("POST", "**/interactions/*/transfer").as("transfer");
      cy.get('[role="dialog"]').contains("button", /^Transfer$/).click();
      cy.wait("@transfer").its("request.body").should((body) => {
        expect(body.mode).to.eq("warm");
        expect(body.handover_note).to.contain("refund");
      });
    });
  });

  it("wrap-up outcomes come from the workspace catalogue", () => {
    cy.loginSession("agent").then((agent) => {
      cy.intercept("GET", "**/workspace/dispositions").as("catalogue");
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.wait("@catalogue");
      cy.get('[data-cy="wrap-up-code"]').click();
      cy.contains('[role="option"]', "Needs follow-up").should("be.visible");
    });
  });
});
