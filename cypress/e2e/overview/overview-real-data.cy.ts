// S18 · FLEET-07 / FLEET-41: the Overview never shows constants, and switches to operations on real data.

describe("Overview · real data", () => {
  it("a fresh owner with no traffic sees the checklist and no metric constants", () => {
    cy.apiRegister().then((owner) => {
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      // S33 (ACT-01): a fresh owner answers or skips the one-screen welcome before the checklist.
      cy.get('[data-cy="welcome-skip"]').click();
      cy.get('[data-cy="onboarding-checklist"]').should("be.visible");
      cy.contains("Interactions today").should("not.exist");
      cy.get('[data-cy="overview-today-count"]').should("not.exist");
    });
  });

  it("the first real conversations switch the Overview to operations with real counts and names", () => {
    cy.apiRegister().then((owner) => {
      const names = [1, 2, 3].map((n) => `Real Caller ${n} ${Date.now()}`);
      names.forEach((customerName) =>
        cy.seedCustomerInteraction(owner, { simulation: false, customerName }),
      );
      // Simulations never count as real traffic.
      cy.seedCustomerInteraction(owner, { simulation: true, customerName: `Sim ${Date.now()}` });

      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('[data-cy="onboarding-checklist"]').should("not.exist");
      cy.get('[data-cy="overview-today-count"]').should("have.text", "3");
      cy.get('[data-cy="overview-recent"]').within(() => {
        names.forEach((name) => cy.contains(name).should("be.visible"));
        cy.contains(/^Sim /).should("not.exist");
      });
    });
  });

  it("a queued conversation with no start time doesn't hide that there are more today than loaded", () => {
    cy.apiRegister().then((owner) => {
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: `Busy ${Date.now()}`, count: 100 });
      // Created last, so it is among the newest 100 the Overview loads, but it has no started_at.
      cy.seedCustomerInteraction(owner, {
        simulation: false,
        customerName: `Queued ${Date.now()}`,
        status: "queued",
        notStarted: true,
      });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('[data-cy="overview-today-count"]').should("have.text", "99+");
    });
  });
});
