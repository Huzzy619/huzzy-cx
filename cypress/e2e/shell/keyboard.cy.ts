// S24 · INT-02…05 / IA-24 / SPACE-02: shortcut map, G-navigation, list search focus, collapsible rail.

describe("Shell · keyboard and rail", () => {
  it("? opens the shortcut map; G then R goes to Reports; / focuses list search; keys are ignored while typing", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get("body").type("?");
      cy.get('[data-cy="shortcut-map"]').should("be.visible").and("contain", "Go to Reports");
      cy.get("body").type("{esc}");
      cy.get('[data-cy="shortcut-map"]').should("not.exist");

      cy.get("body").type("g");
      cy.get("body").type("r");
      cy.location("pathname").should("eq", "/app/reports");

      cy.visitApp("/app/customers");
      cy.get("body").type("/");
      cy.focused().should("have.attr", "aria-label").and("match", /^Search/);
      // Typing in the search box must not trigger navigation.
      cy.focused().type("gr");
      cy.location("pathname").should("eq", "/app/customers");
    });
  });

  it("the header Help button opens the same map", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get('header button[aria-label="Keyboard shortcuts and help"]').click();
      cy.get('[data-cy="shortcut-map"]').should("be.visible");
    });
  });

  it("[ collapses the sidebar to a 56px rail with tooltips, and it stays collapsed after reload", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get("aside").invoke("outerWidth").should("be.gt", 200);
      cy.get("body").type("[");
      cy.get("aside").invoke("outerWidth").should("eq", 56);
      cy.get('aside a[aria-label="Reports"]').should("exist");
      cy.reload();
      cy.contains("Checking your session…").should("not.exist");
      cy.get("aside").invoke("outerWidth").should("eq", 56);
      cy.get('header button[aria-label="Expand sidebar"]').click();
      cy.get("aside").invoke("outerWidth").should("be.gt", 200);
    });
  });
});
