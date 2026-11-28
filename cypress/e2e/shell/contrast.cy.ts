// S22 · TOK-14 / CMP-50: text and status colours meet AA contrast on key console pages, in both themes.
export {};

const pages = ["/app", "/app/workspace/omnichannel", "/app/reports", "/app/settings/team"];

function setTheme(theme: "light" | "dark") {
  cy.window().then((win) => win.localStorage.setItem("theme", theme));
}

describe("Shell · colour contrast", () => {
  (["light", "dark"] as const).forEach((theme) => {
    it(`${theme} theme: no colour-contrast violations on key pages`, () => {
      cy.loginSession("owner").then(() => {
        pages.forEach((path) => {
          cy.visitApp("/app");
          setTheme(theme);
          cy.visitApp(path);
          cy.get("html").should(theme === "dark" ? "have.class" : "not.have.class", "dark");
          cy.get("aside").should("be.visible");
          // The wordmark is a logotype, which WCAG 1.4.3 exempts from contrast minimums.
          cy.checkA11y({ rules: ["color-contrast"], exclude: ['[aria-label="Kora CX home"]'] });
        });
      });
    });
  });
});
