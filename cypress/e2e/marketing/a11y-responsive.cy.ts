// S34 · ACT-56, CMP-73: at 360 px the key marketing pages have no horizontal overflow and no serious axe violations.

export {};

const pages = ["/", "/product", "/pricing", "/contact"];

describe("Marketing at 360 px", () => {
  pages.forEach((path) => {
    it(`${path} fits 360 px and passes axe`, () => {
      cy.viewport(360, 740);
      cy.visit(path);
      cy.get("h1").should("be.visible");
      cy.document().then((doc) => {
        expect(doc.documentElement.scrollWidth, "no horizontal overflow").to.be.at.most(360);
      });
      cy.checkA11y();
    });
  });

  it("the hero illustration holds still with reduced motion", () => {
    cy.visit("/", {
      onBeforeLoad(win) {
        const original = win.matchMedia.bind(win);
        win.matchMedia = (query: string) =>
          query.includes("prefers-reduced-motion")
            ? ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
            : original(query);
      },
    });
    cy.get('[data-cy="hero-product-loop"]').should("have.attr", "data-scene", "call");
    cy.wait(5000);
    cy.get('[data-cy="hero-product-loop"]').should("have.attr", "data-scene", "call");
    cy.contains('[role="tab"]', "Escalation").click({ force: true });
    cy.get('[data-cy="hero-product-loop"]').should("have.attr", "data-scene", "escalation");
  });
});
