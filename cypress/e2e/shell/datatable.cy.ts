// S23 · CMP-30/32/34: lists page on the server, show the server's total, and keep page + search in the URL.

describe("Lists · server paging", () => {
  it("customers: 60 records → '60 customers', 25 per page, Next/Previous, search on the server, state survives reload", () => {
    cy.apiRegister().then((owner) => {
      const prefix = `Pager${Date.now()}`;
      cy.task("db:seedCustomers", { organisationId: owner.organisationId, count: 60, prefix }).should("eq", "60");
      cy.loginSession("owner", { email: owner.email });

      cy.visitApp("/app/customers");
      cy.get('[data-cy="list-total"]').should("have.text", "60 customers");
      cy.get("tbody tr").should("have.length", 25);
      cy.get('[data-cy="list-range"]').should("have.text", "Showing 1–25 of 60");

      cy.get('[data-cy="list-next"]').click();
      cy.location("search").should("contain", "page=2");
      cy.get('[data-cy="list-range"]').should("have.text", "Showing 26–50 of 60");
      cy.get('[data-cy="list-next"]').click();
      cy.get("tbody tr").should("have.length", 10);
      cy.get('[data-cy="list-next"]').should("be.disabled");

      cy.reload();
      cy.contains("Checking your session…").should("not.exist");
      cy.get('[data-cy="list-range"]').should("have.text", "Showing 51–60 of 60");

      // Search runs on the server across every page, and returns to page 1.
      cy.get('input[aria-label^="Search"]').type(`${prefix} 5`);
      cy.location("search").should("contain", "q=").and("not.contain", "page=");
      cy.get('[data-cy="list-total"]').should("have.text", "11 customers"); // "… 5" and "… 50"–"… 59"
      cy.get('[data-cy="list-prev"]').should("not.exist");
    });
  });
});
