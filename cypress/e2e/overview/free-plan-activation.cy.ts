// S33 · ACT-40: on Free, every required step is reachable; the seat limit shows only on the optional Invite step.

export {};

describe("Free plan activation", () => {
  it("shows the seat limit on the optional invite step only", () => {
    cy.apiRegister().then((owner) => {
      cy.task("db:setOrganisationPlan", { organisationId: owner.organisationId, planCode: "kora_default" });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('[data-cy="welcome-skip"]').click();
      cy.get('[data-cy="onboarding-checklist"]').within(() => {
        cy.get('[data-cy="onboarding-step-team"]').should("contain", "Optional").and("contain", "1 seat");
        ["talk", "agent", "channel", "route"].forEach((id) => {
          cy.get(`[data-cy="onboarding-step-${id}"]`).should("not.contain", "seat").and("not.contain", "Optional");
        });
        cy.get('[data-cy="step-action-talk"]').should("be.enabled");
      });
      // The required path's first step works on Free: it creates and opens an agent.
      cy.get('[data-cy="step-action-talk"]').click();
      cy.location("pathname", { timeout: 30000 }).should("match", /voice-agents\/[0-9a-f-]{36}$/);
      cy.get('[data-cy="try-it-panel"]').should("be.visible");
    });
  });
});
