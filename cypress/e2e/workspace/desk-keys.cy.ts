// S17 · INT-12/15/16/18: dock keys work without the mouse, and never fire while typing.

describe("Desk · keyboard", () => {
  // S21: below 1280 px Tools & wrap-up is a sheet; this spec is about keys on the full layout.
  beforeEach(() => cy.viewport(1400, 900));

  it("Shift+T opens transfer, Shift+M toggles mute, Shift+E ends the call; typing in notes doesn't trigger them", () => {
    cy.loginSession("agent").then((agent) => {
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('header [data-cy="presence-select"]').click();
      cy.contains('[role="menuitem"]', /^Available$/).click();
      cy.seedDeskOffer(agent);
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="dock-mute"]').should("exist");

      cy.get("body").type("{shift}T");
      cy.get('[role="dialog"]').should("contain", "Transfer to another queue");
      cy.get("body").type("{esc}");
      cy.get('[role="dialog"]').should("not.exist");

      cy.get('[data-cy="dock-mute"]').invoke("attr", "aria-pressed").then((before) => {
        cy.get("body").type("{shift}M");
        cy.get('[data-cy="dock-mute"]').should("not.have.attr", "aria-pressed", before);
      });

      cy.get("#wrap-up-notes").type("Shift letters TME in notes");
      cy.get('[role="dialog"]').should("not.exist");
      cy.get('[data-cy="dock-end"]').should("exist");

      // Keys typed into a field stay in the field; leave it before using a dock key.
      cy.get("#wrap-up-notes").blur();
      cy.get("body").type("{shift}E");
      cy.get('[data-cy="dock-end"]').should("not.exist");
    });
  });
});
