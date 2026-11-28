// S21 · SPACE-36 / CMP-70: Zone 4 becomes a sheet < 1280px, Zone 1 a summary strip < 1024px, a notice < 768px.

describe("Desk · narrow layouts", () => {
  it("adapts at 1100, 900 and 700px", () => {
    cy.loginSession("agent").then(() => {
      cy.viewport(1100, 800);
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('[data-cy="desk-canvas"]').should("have.attr", "data-layout", "narrow");
      cy.get('[data-cy="desk-identity"]').should("be.visible");
      cy.get('[data-cy="desk-tools"]').should("not.exist");
      cy.get('[data-cy="desk-tools-toggle"]').click();
      cy.get('[data-cy="desk-tools-sheet"]').should("be.visible").find('[data-cy="desk-tools"]').should("exist");
      cy.get("body").type("{esc}");

      cy.viewport(900, 800);
      cy.get('[data-cy="desk-canvas"]').should("have.attr", "data-layout", "narrower");
      cy.get('[data-cy="desk-identity-strip"]').should("be.visible");
      cy.get('[data-cy="desk-identity"]').should("not.exist");
      cy.get('[data-cy="desk-timeline"]').should("be.visible");

      cy.viewport(700, 800);
      cy.get('[data-cy="desk-narrow-notice"]').should("contain", "Use a larger screen for the desk");
      cy.get('[data-cy="desk-narrow-notice"] a').should("have.attr", "href", "/app/interactions");
      cy.get('[data-cy="desk-timeline"]').should("not.exist");
    });
  });
});
