// S33 · ACT-30–32, CMP-26: sample data from an empty Reports page, excluded from real metrics, removable, auto-off.

export {};

describe("Sample mode", () => {
  it("turns on from empty Reports, stays out of real metrics, and is removed in one click", () => {
    cy.apiRegister().then((owner) => {
      const api = (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
      const headers = { Authorization: `Bearer ${owner.accessToken}` };
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app/reports");
      cy.get('[data-cy="reports-empty"]').should("be.visible");
      cy.get('[data-cy="sample-enable"]').click();

      cy.get('[data-cy="sample-banner"]').should("be.visible");
      cy.get('[data-cy="sample-badge"]').should("have.length.greaterThan", 0);
      cy.request({ url: `${api}/api/v1/${owner.organisationId}/analytics/summary?mode=real`, headers })
        .its("body.current.conversations")
        .should("eq", 0);

      cy.visitApp("/app/interactions?view=all");
      cy.get('[data-cy="sample-banner"]').should("be.visible");
      cy.get("table [data-cy='sample-badge']").should("have.length.greaterThan", 0);

      cy.get('[data-cy="sample-remove"]').click();
      cy.get('[data-cy="sample-banner"]').should("not.exist");
      cy.request({ url: `${api}/api/v1/${owner.organisationId}/onboarding/profile`, headers })
        .its("body.sample_count")
        .should("eq", 0);
    });
  });

  it("the first real conversation switches sample mode off and offers removal", () => {
    cy.apiRegister().then((owner) => {
      const api = (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
      const headers = { Authorization: `Bearer ${owner.accessToken}` };
      cy.ensureCentre(owner);
      cy.request({ method: "POST", url: `${api}/api/v1/${owner.organisationId}/sample-data`, headers })
        .its("status")
        .should("eq", 201);
      cy.task("db:seedRealInteraction", { organisationId: owner.organisationId })
        .its("sample_mode")
        .should("eq", false);
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app/reports");
      cy.get('[data-cy="sample-banner"]').should("contain", "first real conversation");
    });
  });
});
