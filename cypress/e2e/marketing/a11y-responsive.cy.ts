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

  it("the hero story holds its final frame with reduced motion", () => {
    cy.visit("/", {
      onBeforeLoad(win) {
        const original = win.matchMedia.bind(win);
        win.matchMedia = (query: string) =>
          query.includes("prefers-reduced-motion")
            ? ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
            : original(query);
      },
    });
    // The story shows its final, fully explained frame and does not move.
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-state", "final");
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-beat", "score");
    cy.wait(3000);
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-beat", "score");
    cy.get('[data-cy="hero-story"]').within(() => {
      cy.contains("Ama took the call").should("be.visible");
      cy.contains("Supervisor whispering to Ama").should("be.visible");
      cy.contains("Quality 92").should("be.visible");
    });
  });
});
