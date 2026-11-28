// S33 · ACT-01, ACT-02, FLEET-44: welcome step, then "Talk to your agent" opens the studio's Try it panel.

export {};

describe("Activation fast path", () => {
  it("a fresh owner picks Fintech and talks to a template agent within the time budget", () => {
    cy.apiRegister().then((owner) => {
      const started = Date.now();
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('[data-cy="welcome-step"]').within(() => {
        cy.get('[data-cy="goal-inbound_calls"]').click();
        cy.get('[data-cy="industry-fintech"]').click();
        cy.get('[data-cy="welcome-continue"]').click();
      });

      cy.get('[data-cy="onboarding-checklist"]').within(() => {
        // Talk to your agent comes first and shows its time estimate (ACT-04).
        cy.get('[data-cy^="onboarding-step-"]').first().should("have.attr", "data-cy", "onboarding-step-talk");
        cy.get('[data-cy="step-estimate-talk"]').should("contain", "min");
        cy.get('[data-cy="step-action-talk"]').click();
      });

      cy.location("pathname", { timeout: 30000 }).should("match", /\/app\/designer\/voice-agents\/[0-9a-f-]{36}$/);
      cy.location("search").should("contain", "try=1");
      cy.contains("h1", "Card block and unblock").should("be.visible");
      cy.get('[data-cy="try-it-panel"]').should("have.attr", "data-open", "true");
      cy.get('[data-cy="try-it-greeting"]').should("contain", "card support");
      cy.get('[data-cy="try-it-input"]').should("be.visible").and("be.enabled");
      cy.then(() => {
        // A time budget for the path, not a business metric.
        expect(Date.now() - started).to.be.lessThan(90_000);
      });
    });
  });

  it("skipping the welcome still offers the blank template first", () => {
    cy.apiRegister().then((owner) => {
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('[data-cy="welcome-skip"]').click();
      cy.get('[data-cy="onboarding-step-talk"]').should("have.attr", "data-done", "false");
      cy.get('[data-cy="overview-try-template"]').should("be.visible");
    });
  });
});
