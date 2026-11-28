// S34 · SPACE-03, ACT-54: Help in the console opens the map with docs links on the configured docs base.

export {};

describe("Help → docs", () => {
  it("the shortcut map lists docs links", () => {
    cy.loginSession("owner");
    cy.visitApp("/app");
    cy.get('[aria-label="Keyboard shortcuts and help"]').click();
    cy.get('[data-cy="help-docs"]').within(() => {
      cy.get('[data-cy="help-doc-link"]').should("have.length.at.least", 4);
      // Without NEXT_PUBLIC_DOCS_URL the base is the on-site /docs stand-in; with it, the Mintlify host.
      cy.contains("a", "Quickstart").invoke("attr", "href").should("match", /(^\/docs|^https?:\/\/)[^ ]*getting-started$/);
      cy.contains("a", "Telephony and BYOC").invoke("attr", "href").should("match", /voice$/);
    });
  });
});
