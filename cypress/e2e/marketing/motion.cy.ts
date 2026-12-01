// Marketing motion (anime.js): scenes tell their story when on screen, pause off screen, and show
// their final, fully explained frame to visitors who prefer reduced motion.

export {};

const reduceMotion = {
  onBeforeLoad(win: Window) {
    const original = win.matchMedia.bind(win);
    win.matchMedia = (query: string) =>
      query.includes("prefers-reduced-motion")
        ? ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
        : original(query);
  },
};

const homeScenes = ["scene-publish-gate", "scene-intervention", "scene-approval"];
const productScenes = ["scene-studio", "scene-workflow", "scene-intervention", "scene-quality", "scene-campaign"];

describe("Marketing motion", () => {
  it("the hero story moves through its beats", () => {
    cy.visit("/");
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-state", "playing");
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-beat", "answer");
    cy.get('[data-cy="hero-story"]', { timeout: 8000 }).should("have.attr", "data-beat", "handoff");
  });

  it("the loop diagram draws as the visitor scrolls and lights the last stage", () => {
    cy.visit("/");
    cy.get('[data-cy="loop-diagram"] [data-anim="loop-node"]').last().should("have.attr", "data-lit", "false");
    cy.get('[data-cy="loop-diagram"]').scrollIntoView({ offset: { top: -200, left: 0 } });
    cy.get('[data-cy="loop-diagram"] [data-anim="loop-node"]', { timeout: 6000 })
      .last()
      .should("have.attr", "data-lit", "true");
  });

  it("a scene plays on screen and pauses off screen", () => {
    cy.visit("/");
    cy.get('[data-cy="scene-approval"]').should("have.attr", "data-state", "paused");
    cy.get('[data-cy="scene-approval"]').scrollIntoView();
    cy.get('[data-cy="scene-approval"]').should("have.attr", "data-state", "playing");
    cy.scrollTo("top");
    cy.get('[data-cy="scene-approval"]').should("have.attr", "data-state", "paused");
  });

  it("with reduced motion every scene on / and /product holds its final frame", () => {
    cy.visit("/", reduceMotion);
    cy.get('[data-cy="hero-story"]').should("have.attr", "data-state", "final");
    cy.get('[data-cy="loop-diagram"]').should("have.attr", "data-state", "final");
    homeScenes.forEach((cyId) => cy.get(`[data-cy="${cyId}"]`).should("have.attr", "data-state", "final"));
    cy.get('[data-cy="scene-approval"]').within(() => {
      cy.contains("Not allowed").should("be.visible");
    });

    cy.visit("/product", reduceMotion);
    productScenes.forEach((cyId) => cy.get(`[data-cy="${cyId}"]`).should("have.attr", "data-state", "final"));
    cy.get('[data-cy="scene-campaign"]').within(() => cy.contains("4,812").should("be.visible"));
  });
});
