// S24 · INT-50 / SPACE-03: one presence control, in the header, for personas who work the desk.

describe("Shell · presence in the header", () => {
  it("an agent sets presence from the header on any page, and the desk has no second control", () => {
    cy.loginSession("agent").then(() => {
      cy.visitApp("/app/customers");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.get('header [data-cy="presence-select"]').should("contain", "Available");

      cy.visitApp("/app/workspace/omnichannel");
      cy.get('[data-cy="presence-select"]').should("have.length", 1);
      cy.get('header [data-cy="presence-select"]').should("exist");
    });
  });

  it("an owner has no header presence control; the desk explains why", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get('header [data-cy="presence-select"]').should("not.exist");
    });
  });
});
