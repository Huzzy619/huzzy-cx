// S21 · TOK-40/41: Compact is a per-user preference; desk text drops to 13px and the zones stay put.

describe("Profile · desk density", () => {
  it("switches to Compact, persists it, and the desk uses 13px text with zones unmoved", () => {
    cy.loginSession("agent").then(() => {
      cy.viewport(1400, 900);
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('[data-cy="desk-timeline"]').then(($timeline) => {
        const before = $timeline[0].getBoundingClientRect().left;

        cy.visitApp("/app/profile");
        cy.intercept("PUT", "**/me/preferences").as("save");
        cy.get('[data-cy="density-compact"]').click();
        cy.wait("@save").its("request.body.density").should("eq", "compact");
        cy.get('[data-cy="density-compact"]').should("have.attr", "aria-checked", "true");

        cy.visitApp("/app/workspace/omnichannel");
        cy.get('[data-cy="desk-canvas"]').should("have.attr", "data-density", "compact");
        cy.get('[data-cy="desk-timeline"] li').first().should("have.css", "font-size", "13px");
        cy.get('[data-cy="desk-timeline"]').should(($after) => {
          expect(Math.abs($after[0].getBoundingClientRect().left - before)).to.be.lessThan(2);
        });
      });

      // Put it back so other desk specs keep the default.
      cy.visitApp("/app/profile");
      cy.get('[data-cy="density-default"]').click();
      cy.get('[data-cy="density-default"]').should("have.attr", "aria-checked", "true");
    });
  });
});
