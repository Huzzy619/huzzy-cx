// S18 · PRIN-33 / IA-25 / SPACE-03: no dead header controls, and identity appears once (Help/Collapse built in S24).

describe("Shell · no dead controls", () => {
  it("Help and Collapse work (S24), and the header has no role badge", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get("header").within(() => {
        cy.contains(/^WORKSPACE OWNER$/).should("not.exist");
      });
      cy.get('header [aria-label="Keyboard shortcuts and help"]').click();
      cy.get('[data-cy="shortcut-map"]').should("be.visible");
      cy.get("body").type("{esc}");
      cy.get('header [aria-label="Collapse sidebar"]').click();
      cy.get("aside").invoke("outerWidth").should("eq", 56);
      cy.get('header [aria-label="Expand sidebar"]').click();
      cy.get("aside").invoke("outerWidth").should("be.gt", 200);
    });
  });

  it("the sidebar shows the workspace at the top and the user once at the bottom", () => {
    cy.loginSession("owner").then((session) => {
      cy.visitApp("/app");
      cy.get("aside").within(() => {
        cy.contains(/^Signed in$/i).should("not.exist");
        cy.get('[data-cy="profile-menu"]').should("contain", session.fullName || "Cypress Owner");
      });
    });
  });

  it("every remaining header button does something", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get("header").contains("button", "Search").click();
      cy.get('[aria-label="Command palette"]').should("be.visible");
      cy.get("body").type("{esc}");
      cy.get("header").find('[aria-label*="otification"]').first().click();
      cy.get('[role="dialog"], [data-radix-popper-content-wrapper]').should("exist");
    });
  });
});
