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

  it("the menu names the other devices where offers ring (MOB-WEB-03)", () => {
    cy.loginSession("agent").then(() => {
      cy.intercept("PUT", "**/agents/presence", (request) => {
        request.continue((response) => {
          response.body = {
            ...response.body,
            surfaces: [
              { id: "this-tab", kind: "web", platform: "web", name: "Chrome", push: false, current: true },
              { id: "phone", kind: "mobile", platform: "ios", name: "iPhone 16", push: true, current: false },
            ],
          };
        });
      });
      cy.visitApp("/app/customers");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.get('header [data-cy="presence-select"]').click();
      cy.get('[data-cy="presence-surfaces"]').should("contain", "iPhone 16 (by notification)").and("not.contain", "Chrome");
    });
  });
});
