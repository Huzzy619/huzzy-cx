export {};

// S20 DAG-25/26: New workflow opens a template picker; nothing is created until you confirm.

describe("Workflow templates", () => {
  it("cancelling the picker creates nothing; confirming creates a draft with the template's steps", () => {
    cy.loginSession("owner");
    cy.intercept("POST", "**/workflows/definitions").as("create");
    cy.tenantRequest<{ count: number }>("GET", "/workflows/definitions?page_size=1").then((before) => {
      cy.visitApp("/app/designer/workflows");
      cy.contains("button", /New workflow/i).first().click();
      cy.get('[data-cy="new-workflow-dialog"]').within(() => {
        cy.get('[data-cy="template-verify-route"]').click().should("have.attr", "aria-checked", "true");
        cy.contains("button", /^Cancel$/).click();
      });
      cy.get('[data-cy="new-workflow-dialog"]').should("not.exist");
      cy.tenantRequest<{ count: number }>("GET", "/workflows/definitions?page_size=1").its("count").should("eq", before.count);

      cy.contains("button", /New workflow/i).first().click();
      cy.get('[data-cy="new-workflow-dialog"]').within(() => {
        cy.get("#workflow-name").type(`Verify route ${Date.now()}`);
        cy.get('[data-cy="template-verify-route"]').click();
        cy.contains("button", /Create and open/i).click();
      });
      cy.wait("@create").its("response.statusCode").should("eq", 200);
      cy.location("pathname", { timeout: 20000 }).should("match", /\/app\/designer\/workflows\/[0-9a-f-]{36}$/);
      cy.get(".react-flow__node").should("have.length", 7);
      cy.contains(".react-flow__node", "Verify identity").should("be.visible");
      cy.contains(".react-flow__node", "Verified?").should("be.visible");
      cy.tenantRequest<{ count: number }>("GET", "/workflows/definitions?page_size=1").its("count").should("eq", before.count + 1);
    });
  });
});
