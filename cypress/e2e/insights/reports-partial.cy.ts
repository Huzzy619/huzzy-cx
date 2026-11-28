// S18 · CMP-23 / INS-14: say when only part of the data is shown, and draw one bar per day of the range.

describe("Reports & History · partial data", () => {
  it("with more than 100 conversations, Reports and History say they show the latest 100 of the total", () => {
    cy.apiRegister().then((owner) => {
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: `Bulk ${Date.now()}`, count: 101 });
      cy.loginSession("owner", { email: owner.email });

      cy.visitApp("/app/reports");
      cy.get('[data-cy="partial-notice"]').should("contain", "latest 100 of 101");
      // Advice must be something that works: the range filter can't load older rows, so don't suggest it.
      cy.get('[data-cy="partial-notice"]').should("not.contain", "Narrow the date range");

      // History pages on the server (S23), so it shows every conversation rather than a partial notice.
      cy.visitApp("/app/workspace/history");
      cy.get('[data-cy="list-total"]').should("have.text", "101 conversations");
      cy.get('[data-cy="partial-notice"]').should("not.exist");
    });
  });

  it("with fewer than 100 conversations there is no partial notice, and 30 days draws 30 bars", () => {
    cy.apiRegister().then((owner) => {
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: `Few ${Date.now()}`, count: 3 });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app/reports");
      cy.contains("button", "30 days").click().should("have.attr", "aria-pressed", "true");
      cy.get('[data-cy="day-bar"]').should("have.length", 30);
      cy.contains("button", "7 days").click();
      cy.get('[data-cy="day-bar"]').should("have.length", 7);
      cy.get('[data-cy="partial-notice"]').should("not.exist");
    });
  });
});
