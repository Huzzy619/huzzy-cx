// S25 · RT-20/21/30/31 · SPACE-05/32 · INS-04: offers, notifications and conversations update without a reload.

describe("Realtime · live updates", () => {
  it("a new offer appears on the desk without a reload, and the tab title counts it", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.window().its("__koraRealtime").invoke("state").should("eq", "live");
      cy.get('[data-cy="desk-offer"]').should("have.length", 0);

      cy.seedDeskOffer(agent);
      // Push only: while live the desk does not poll, so this must arrive by the socket.
      cy.get('[data-cy="desk-offer"]', { timeout: 2500 }).should("have.length", 1);
      cy.title().should("match", /^\(1\) /);
    });
  });

  it("a notification raises the bell count live; Mark all read clears it; the page lists it", () => {
    cy.apiRegister().then((owner) => {
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.window().its("__koraRealtime").invoke("state").should("eq", "live");
      cy.get('[data-cy="bell-count"]').should("not.exist");
      const title = `Live ${Date.now()}`;
      cy.task("db:seedNotification", { organisationId: owner.organisationId, email: owner.email, title });
      cy.get('[data-cy="bell-count"]', { timeout: 5000 }).should("have.text", "1");
      cy.get('button[aria-label^="Notifications"]').click();
      cy.contains("button", "Mark all read").click();
      cy.get('[data-cy="bell-count"]').should("not.exist");
      cy.visitApp("/app/notifications");
      cy.get('[data-cy="notification-row"]').should("contain", title);
    });
  });

  it("a conversation's change updates the Conversations list in place", () => {
    cy.loginSession("owner").then((owner) => {
      const name = `Changing ${Date.now()}`;
      cy.seedCustomerInteraction(owner, { simulation: false, customerName: name, status: "in_progress" }).then(({ interaction_id }) => {
        cy.visitApp("/app/interactions?view=all");
        cy.window().its("__koraRealtime").invoke("state").should("eq", "live");
        cy.contains("tr", name).should("contain", "In progress");
        cy.task("db:updateInteraction", { interactionId: interaction_id, status: "completed" });
        cy.contains("tr", name, { timeout: 10000 }).should("contain", "Completed");
      });
    });
  });

  it("when the socket drops, a strip says live updates are reconnecting, and it clears on recovery", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.window().its("__koraRealtime").invoke("state").should("eq", "live");
      cy.get('[data-cy="connection-strip"]').should("not.exist");
      cy.window().its("__koraRealtime").invoke("close");
      cy.get('[data-cy="connection-strip"]').should("contain", "Reconnecting live updates");
      cy.get('[data-cy="connection-strip"]', { timeout: 20000 }).should("not.exist");
    });
  });
});
